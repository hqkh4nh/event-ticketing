import { Injectable, NotFoundException } from '@nestjs/common';
import { isUUID } from 'class-validator';

import { EventCategory, Prisma } from '../../generated/prisma';
import { EventsService } from '../events/events.service';
import { OrdersService } from '../orders/orders.service';
import {
  type AssistantActionDto,
  type AssistantChatDto,
  type AssistantSourceDto,
  type AssistantTool,
} from './assistant.dto';
import { eventContent } from './content/knowledge-content';
import { KnowledgeService } from './knowledge.service';
import { normalized } from './retrieval';

const uuid = (value: unknown): value is string =>
  typeof value === 'string' && isUUID(value);
const shortText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length <= 800;
const fields = { type: 'object' };
const string = (description: string) => ({ type: 'string', description });

export const declarations = [
  {
    name: 'search_knowledge',
    description:
      'Retrieve eTicket FAQs, terms, privacy policy, and the public policy of a specified event. For event-specific policy use a known event ID or find it first.',
    parameters: {
      ...fields,
      properties: {
        query: string('Standalone question for retrieval'),
        eventId: string('Known public event UUID'),
      },
      required: ['query'],
    },
  },
  {
    name: 'search_events',
    description:
      'Find upcoming public events. Use positive descriptive search terms. Use an empty query for filter-only browsing.',
    parameters: {
      ...fields,
      properties: {
        query: string('Semantic cues or event title, without hard filters'),
        city: string('Explicit city'),
        category: { type: 'string', enum: Object.values(EventCategory) },
        from: string('Inclusive local calendar date YYYY-MM-DD in Vietnam'),
        through: string('Inclusive local calendar date YYYY-MM-DD in Vietnam'),
        maxPriceVnd: {
          type: 'integer',
          description: 'Maximum ticket price in VND',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_event_details',
    description:
      'Read current ticket prices and remaining counts for a known public event.',
    parameters: {
      ...fields,
      properties: {
        eventId: string(
          'Known public event UUID. Omit only if the context identifies exactly one event.',
        ),
      },
    },
  },
  {
    name: 'get_my_orders',
    description:
      'Read the authenticated attendee’s pending unexpired orders, or one owned order by UUID. Use for live status, including after payment.',
    parameters: {
      ...fields,
      properties: {
        orderId: string(
          'Exact order UUID provided by the attendee. Omit to list pending orders.',
        ),
      },
    },
  },
  {
    name: 'prepare_checkout',
    description:
      'Prepare an inline ticket selection for the user to review. Use for buy, reserve, book or go-to-checkout requests for new tickets. Read-only. The user must press the checkout button to create an order.',
    parameters: {
      ...fields,
      properties: {
        eventId: string(
          'Known public event UUID. Omit if exactly one event is in context.',
        ),
        ticketTypeName: string(
          'Ticket tier explicitly named by the user. Omit when unspecified.',
        ),
        quantity: {
          type: 'integer',
          minimum: 1,
          description: 'Quantity explicitly requested by the user.',
        },
      },
    },
  },
];

export type ToolResult = {
  data: object;
  sources?: AssistantSourceDto[];
  actions?: AssistantActionDto[];
};

function calendarDate(value: unknown): Date | undefined {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value)
    return;
  return new Date(date.getTime() - 7 * 60 * 60 * 1000);
}

@Injectable()
export class AssistantToolsService {
  constructor(
    private readonly knowledge: KnowledgeService,
    private readonly events: EventsService,
    private readonly orders: OrdersService,
  ) {}

  async run(
    name: AssistantTool,
    args: Record<string, unknown>,
    request: AssistantChatDto,
    userId: string,
    knownEventIds: string[],
    signal: AbortSignal,
  ): Promise<ToolResult> {
    const eventId =
      args.eventId ??
      (knownEventIds.length === 1 ? knownEventIds[0] : undefined);
    if (eventId !== undefined && !uuid(eventId))
      return { data: { status: 'INVALID_ARGUMENT' } };
    switch (name) {
      case 'search_knowledge': {
        if (!shortText(args.query) || !args.query.trim())
          return { data: { status: 'INVALID_ARGUMENT' } };
        const entries = await this.knowledge.search(
          args.query,
          request.locale,
          eventId,
          signal,
        );
        return {
          data: {
            documents: entries.map(({ id, kind, title, text }) => ({
              source: `${kind}:${id}`,
              title,
              text,
            })),
          },
          sources: entries.map(({ id, kind, title }) => ({ id, kind, title })),
        };
      }
      case 'search_events':
        return this.searchEvents(args, signal);
      case 'get_event_details':
        return eventId
          ? this.eventDetails(eventId)
          : { data: { status: 'EVENT_REQUIRED' } };
      case 'get_my_orders':
        return this.myOrders(userId, args.orderId ?? request.orderId);
      case 'prepare_checkout':
        return eventId
          ? this.prepareCheckout(eventId, args.ticketTypeName, args.quantity)
          : { data: { status: 'EVENT_REQUIRED' } };
    }
  }

  private async searchEvents(
    args: Record<string, unknown>,
    signal: AbortSignal,
  ): Promise<ToolResult> {
    const { query, city, category, maxPriceVnd } = args;
    const from = calendarDate(args.from);
    const through = calendarDate(args.through);
    if (
      !shortText(query) ||
      (city !== undefined &&
        (!shortText(city) || !city.trim() || city.length > 100)) ||
      (category !== undefined &&
        !Object.values(EventCategory).includes(category as EventCategory)) ||
      (args.from !== undefined && !from) ||
      (args.through !== undefined && !through) ||
      (from && through && from > through) ||
      (maxPriceVnd !== undefined &&
        (typeof maxPriceVnd !== 'number' ||
          !Number.isSafeInteger(maxPriceVnd) ||
          maxPriceVnd < 0))
    ) {
      return { data: { status: 'INVALID_ARGUMENT' } };
    }
    const filters: Prisma.EventWhereInput = {
      category: category as EventCategory | undefined,
      startAt: {
        gte: from,
        lt: through && new Date(through.getTime() + 86_400_000),
      },
      ...(typeof maxPriceVnd === 'number'
        ? { ticketTypes: { some: { priceVnd: { lte: BigInt(maxPriceVnd) } } } }
        : {}),
    };
    const events = await this.knowledge.publicEvents(filters);
    const ranked = await this.knowledge.rank(
      events
        .filter(
          (event) =>
            !city || normalized(event.city) === normalized(city as string),
        )
        .map((event) => ({
          key: `event:${event.id}`,
          event,
          ...eventContent(event),
        })),
      query,
      signal,
    );

    const details = await Promise.all(
      ranked.map(({ event }) => this.eventDetails(event.id, true)),
    );
    return {
      data: { events: details.flatMap((result) => result.actions ?? []) },
      actions: details.flatMap((result) => result.actions ?? []),
      sources: details.flatMap((result) => result.sources ?? []),
    };
  }

  private async eventDetails(id: string, summary = false): Promise<ToolResult> {
    try {
      const {
        title,
        city,
        venue,
        startAt,
        description,
        minPriceVnd,
        ticketTypes,
      } = await this.events.findOne(id);
      if (Date.parse(startAt) < Date.now())
        return { data: { status: 'EVENT_NOT_AVAILABLE' } };
      const action: AssistantActionDto = {
        kind: 'event',
        id,
        title,
        city,
        startAt,
        minPriceVnd,
        ...(!summary && {
          ticketTypes: ticketTypes.map(
            ({ id: ticketId, name, priceVnd, quantityRemaining }) => ({
              id: ticketId,
              name,
              priceVnd,
              quantityRemaining,
            }),
          ),
        }),
      };
      return {
        data: { ...action, venue, description: description.slice(0, 3500) },
        sources: [{ kind: 'event', id, title }],
        actions: [action],
      };
    } catch (error) {
      if (error instanceof NotFoundException)
        return { data: { status: 'EVENT_NOT_AVAILABLE' } };
      throw error;
    }
  }

  private async prepareCheckout(
    eventId: string,
    ticketTypeName: unknown,
    requestedQuantity: unknown,
  ): Promise<ToolResult> {
    if (
      (ticketTypeName !== undefined &&
        (!shortText(ticketTypeName) || !normalized(ticketTypeName))) ||
      (requestedQuantity !== undefined &&
        (typeof requestedQuantity !== 'number' ||
          !Number.isSafeInteger(requestedQuantity) ||
          requestedQuantity < 1))
    ) {
      return { data: { status: 'INVALID_ARGUMENT' } };
    }

    const details = await this.eventDetails(eventId);
    const event = details.actions?.[0];
    if (!event) return details;
    const tickets = event.ticketTypes ?? [];
    if (!tickets.some((ticket) => ticket.quantityRemaining > 0)) {
      return { ...details, data: { status: 'SOLD_OUT', ...event } };
    }

    const label =
      typeof ticketTypeName === 'string' ? normalized(ticketTypeName) : '';
    const exact = label
      ? tickets.find((ticket) => normalized(ticket.name) === label)
      : undefined;
    const possible = label
      ? tickets.filter((ticket) =>
          normalized(ticket.name).startsWith(label + ' '),
        )
      : tickets;
    const selected = exact ?? (possible.length === 1 ? possible[0] : undefined);
    const quantity =
      typeof requestedQuantity === 'number' ? requestedQuantity : 1;
    const selection =
      selected && selected.quantityRemaining >= quantity
        ? { ticketTypeId: selected.id, quantity }
        : undefined;
    const action: AssistantActionDto = {
      ...event,
      kind: 'checkout',
      selection,
    };
    return {
      ...details,
      actions: [action],
      data: {
        status: 'REVIEW_REQUIRED',
        ...action,
        ...(requestedQuantity !== undefined && { requestedQuantity }),
      },
    };
  }

  private async myOrders(
    userId: string,
    orderId: unknown,
  ): Promise<ToolResult> {
    if (orderId !== undefined && !uuid(orderId))
      return { data: { status: 'INVALID_ARGUMENT' } };
    try {
      const orders = orderId
        ? [await this.orders.getById(userId, orderId as string)]
        : (await this.orders.listPending(userId)).slice(0, 3);
      const data = orders.map((order) => {
        const expiresAt = order.payment?.expiresAt;
        const canPay =
          order.status === 'PENDING' &&
          !!expiresAt &&
          Date.parse(expiresAt) > Date.now();
        const status =
          order.status === 'PENDING' && expiresAt && !canPay
            ? 'EXPIRED'
            : order.status;
        return {
          event: order.event.title,
          status,
          canPay,
          expiresAt: canPay ? expiresAt : undefined,
        };
      });
      const actions: AssistantActionDto[] = data.flatMap((order, index) =>
        order.canPay
          ? [
              {
                kind: 'payment',
                id: orders[index].id,
                title: order.event,
                expiresAt: order.expiresAt,
              },
            ]
          : [],
      );
      if (data.some((order) => order.status === 'PAID'))
        actions.push({ kind: 'tickets', title: '' });
      return { data: { orders: data }, actions };
    } catch (error) {
      if (error instanceof NotFoundException)
        return { data: { status: 'ORDER_NOT_FOUND' } };
      throw error;
    }
  }
}
