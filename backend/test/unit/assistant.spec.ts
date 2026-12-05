import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import type { PrismaService } from '../../src/prisma/prisma.service';
import { AssistantChatDto } from '../../src/modules/assistant/assistant.dto';
import { AssistantService } from '../../src/modules/assistant/assistant.service';
import { AssistantToolsService } from '../../src/modules/assistant/assistant-tools.service';
import {
  contentHash,
  embeddingText,
  supportEntries,
} from '../../src/modules/assistant/content/knowledge-content';
import {
  AssistantProviderError,
  OpenAiClient,
} from '../../src/modules/assistant/openai.client';
import { KnowledgeService } from '../../src/modules/assistant/knowledge.service';
import type { EventsService } from '../../src/modules/events/events.service';
import type { OrdersService } from '../../src/modules/orders/orders.service';

const eventId = '019b0001-0000-7000-8000-000000000001';
const orderId = '019b0003-0000-7000-8000-000000000001';
const request = { message: 'Can I get a refund?', locale: 'en' } as const;
const signal = new AbortController().signal;
const embeddingProfile = 'test:embedding-profile';

describe('attendee assistant', () => {
  const generate = jest.fn();
  const run = jest.fn();
  const service = new AssistantService(
    { chatEnabled: true, generate } as unknown as OpenAiClient,
    { run } as unknown as AssistantToolsService,
    new ConfigService({ ASSISTANT_DEMO_TRACE: true }),
  );

  beforeEach(() => jest.resetAllMocks());

  it('validates nested history and rejects empty questions', async () => {
    expect(
      await validate(
        plainToInstance(AssistantChatDto, { ...request, message: '   ' }),
      ),
    ).not.toHaveLength(0);
    expect(
      await validate(
        plainToInstance(AssistantChatDto, {
          ...request,
          history: [{ message: 'x', answer: 'y', eventIds: ['invalid'] }],
        }),
      ),
    ).not.toHaveLength(0);
    expect(
      await validate(plainToInstance(AssistantChatDto, request)),
    ).toHaveLength(0);
  });

  it('relays a real tool response and returns citations from retrieved data only', async () => {
    const modelCall = {
      role: 'assistant',
      content: null,
      reasoning_content: 'reasoning',
      tool_calls: [
        {
          type: 'function',
          id: 'call-1',
          function: {
            name: 'search_knowledge',
            arguments: '{"query":"refunds"}',
          },
        },
      ],
    };
    generate.mockResolvedValueOnce(modelCall).mockResolvedValueOnce({
      role: 'assistant',
      content: JSON.stringify({
        answer: 'Refunds depend on the published event policy.',
        sources: ['terms:cancellation', 'terms:made-up'],
        needsContext: false,
      }),
    });
    run.mockResolvedValue({
      data: { documents: ['Refunds depend on the published event policy.'] },
      sources: [
        {
          kind: 'terms',
          id: 'cancellation',
          title: 'Cancellation and refunds',
        },
      ],
    });

    const response = await service.chat(request, 'attendee');
    expect(run).toHaveBeenCalledWith(
      'search_knowledge',
      { query: 'refunds' },
      request,
      'attendee',
      [],
      expect.any(AbortSignal),
    );
    expect(generate.mock.calls[0][0].tools[0]).toMatchObject({
      type: 'function',
      function: { name: 'search_knowledge', parameters: { type: 'object' } },
    });
    const [assistantMessage, toolMessage] =
      generate.mock.calls[1][0].messages.slice(2);
    expect(assistantMessage).toEqual(modelCall);
    expect(toolMessage).toMatchObject({ role: 'tool', tool_call_id: 'call-1' });
    expect(JSON.parse(toolMessage.content)).toMatchObject({
      sources: [
        { ref: 'terms:cancellation', title: 'Cancellation and refunds' },
      ],
    });
    expect(response).toMatchObject({
      status: 'answered',
      tools: ['search_knowledge'],
      sources: [{ kind: 'terms', id: 'cancellation' }],
    });
    expect(response.sources).toHaveLength(1);
  });

  it('returns an invalid argument tool result without executing malformed JSON', async () => {
    generate
      .mockResolvedValueOnce({
        role: 'assistant',
        content: null,
        tool_calls: [
          {
            type: 'function',
            id: 'bad-arguments',
            function: { name: 'get_my_orders', arguments: 'undefined' },
          },
        ],
      })
      .mockResolvedValueOnce({
        role: 'assistant',
        content: '{"answer":"Which order?","needsContext":true}',
      });
    await service.chat(request, 'invalid-arguments');
    expect(run).not.toHaveBeenCalled();
    expect(generate.mock.calls[1][0].messages.at(-1)).toEqual({
      role: 'tool',
      tool_call_id: 'bad-arguments',
      content: '{"status":"INVALID_ARGUMENT"}',
    });
  });

  it('bounds tool calls and rate limits by account', async () => {
    const toolCalls = Array.from({ length: 6 }, (_, index) => ({
      type: 'function',
      id: String(index),
      function: { name: 'search_knowledge', arguments: '{"query":"refunds"}' },
    }));
    generate.mockResolvedValueOnce({
      role: 'assistant',
      content: null,
      tool_calls: toolCalls,
    });
    generate.mockResolvedValueOnce({
      role: 'assistant',
      content: '{"answer":"Which event?","needsContext":true}',
    });
    run.mockResolvedValue({ data: {} });
    expect(await service.chat(request, 'bounded')).toMatchObject({
      status: 'needs_context',
    });
    expect(run).toHaveBeenCalledTimes(4);
    expect(generate.mock.calls[1][0].tool_choice).toBe('none');

    generate.mockRejectedValue(new AssistantProviderError('AI_HTTP_429'));
    for (let index = 0; index < 8; index++) {
      expect(await service.chat(request, 'limited')).toMatchObject({
        status: 'unavailable',
      });
    }
    expect(await service.chat(request, 'limited')).toMatchObject({
      status: 'rate_limited',
    });
    expect(await service.chat(request, 'separate')).toMatchObject({
      status: 'unavailable',
    });
  });
});

describe('assistant tools and retrieval', () => {
  const findOne = jest.fn();
  const getById = jest.fn();
  const listPending = jest.fn();
  const findMany = jest.fn();
  const publicEvents = jest.fn();
  const embed = jest.fn();
  const knowledge = new KnowledgeService(
    {
      assistantEmbedding: { findMany },
      event: { findMany: publicEvents },
    } as unknown as PrismaService,
    {
      embed,
      embeddingEnabled: true,
      embeddingProfile,
    } as unknown as OpenAiClient,
  );
  const tools = new AssistantToolsService(
    knowledge,
    { findOne } as unknown as EventsService,
    { getById, listPending } as unknown as OrdersService,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    findMany.mockResolvedValue([]);
  });

  it('scopes order lookup to the authenticated buyer and omits checkout secrets from the tool response', async () => {
    getById.mockResolvedValue({
      id: orderId,
      event: { title: 'Concert' },
      status: 'PENDING',
      payment: {
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
        accountNumber: 'private',
        transferCode: 'private',
      },
      tickets: [{ qrPayload: 'private' }],
    });
    const result = await tools.run(
      'get_my_orders',
      { orderId, buyerId: 'another-buyer' },
      request,
      'attendee',
      [],
      signal,
    );
    expect(getById).toHaveBeenCalledWith('attendee', orderId);
    expect(result.actions).toMatchObject([{ kind: 'payment', id: orderId }]);
    expect(result.data).toMatchObject({
      orders: [{ event: 'Concert', status: 'PENDING' }],
    });
    expect(JSON.stringify(result.data)).not.toMatch(
      /private|qrPayload|accountNumber|transferCode/,
    );
    getById.mockRejectedValue(new NotFoundException());
    expect(
      await tools.run(
        'get_my_orders',
        { orderId },
        request,
        'attendee',
        [],
        signal,
      ),
    ).toEqual({ data: { status: 'ORDER_NOT_FOUND' } });
  });

  it('prepares only an available, unambiguous checkout selection', async () => {
    findOne.mockResolvedValue({
      title: 'Concert',
      description: '',
      startAt: new Date(Date.now() + 60_000).toISOString(),
      ticketTypes: [
        {
          id: '019b0002-0000-7000-8000-000000000001',
          name: 'VIP Front Row',
          priceVnd: 400_000,
          quantityRemaining: 3,
        },
        {
          id: '019b0002-0000-7000-8000-000000000002',
          name: 'Standard',
          priceVnd: 200_000,
          quantityRemaining: 10,
        },
      ],
    });
    const approved = await tools.run(
      'prepare_checkout',
      { ticketTypeName: 'VIP', quantity: 2 },
      request,
      'attendee',
      [eventId],
      signal,
    );
    expect(approved).toMatchObject({
      data: { status: 'REVIEW_REQUIRED' },
      actions: [
        {
          kind: 'checkout',
          id: eventId,
          selection: {
            ticketTypeId: '019b0002-0000-7000-8000-000000000001',
            quantity: 2,
          },
        },
      ],
    });
    const tooMany = await tools.run(
      'prepare_checkout',
      { ticketTypeName: 'VIP', quantity: 4 },
      request,
      'attendee',
      [eventId],
      signal,
    );
    expect(tooMany.actions?.[0].selection).toBeUndefined();
    expect(
      await tools.run(
        'prepare_checkout',
        {},
        request,
        'attendee',
        [eventId, orderId],
        signal,
      ),
    ).toEqual({ data: { status: 'EVENT_REQUIRED' } });
    expect(getById).not.toHaveBeenCalled();
  });

  it('uses the order on screen while preserving the authenticated buyer check', async () => {
    getById.mockRejectedValue(new NotFoundException());
    await tools.run(
      'get_my_orders',
      {},
      { ...request, orderId },
      'attendee',
      [],
      signal,
    );
    expect(getById).toHaveBeenCalledWith('attendee', orderId);
    expect(listPending).not.toHaveBeenCalled();
  });

  it('withholds the payment action from an expired order', async () => {
    getById.mockResolvedValue({
      id: orderId,
      event: { title: 'Concert' },
      status: 'PENDING',
      payment: { expiresAt: '2000-01-01T00:00:00.000Z' },
    });
    expect(
      await tools.run(
        'get_my_orders',
        { orderId },
        request,
        'attendee',
        [],
        signal,
      ),
    ).toMatchObject({
      data: { orders: [{ status: 'EXPIRED', canPay: false }] },
      actions: [],
    });
  });

  it('resolves a follow-up to the known event and reads zero inventory live', async () => {
    findOne.mockResolvedValue({
      title: 'Concert',
      description: '',
      startAt: new Date(Date.now() + 60_000).toISOString(),
      ticketTypes: [{ name: 'VIP', priceVnd: 200_000, quantityRemaining: 0 }],
    });
    const result = await tools.run(
      'get_event_details',
      {},
      request,
      'attendee',
      [eventId],
      signal,
    );
    expect(findOne).toHaveBeenCalledWith(eventId);
    expect(result.actions?.[0].ticketTypes?.[0].quantityRemaining).toBe(0);
    findOne.mockRejectedValue(new NotFoundException());
    expect(
      await tools.run(
        'get_event_details',
        {},
        request,
        'attendee',
        [eventId],
        signal,
      ),
    ).toEqual({ data: { status: 'EVENT_NOT_AVAILABLE' } });
  });

  it('filters event search by live visibility, Vietnam dates, budget and city', async () => {
    publicEvents.mockResolvedValue([
      { id: eventId, city: 'Hồ Chí Minh', title: 'Concert' },
      { id: orderId, city: 'Hà Nội', title: 'Other Concert' },
    ]);
    findOne.mockResolvedValue({
      title: 'Concert',
      description: '',
      startAt: new Date(Date.now() + 60_000).toISOString(),
      ticketTypes: [],
      minPriceVnd: 100_000,
    });
    await tools.run(
      'search_events',
      {
        query: '',
        city: 'Ho Chi Minh',
        from: '2030-02-01',
        through: '2030-02-02',
        maxPriceVnd: 100_000,
      },
      request,
      'attendee',
      [],
      signal,
    );
    expect(publicEvents.mock.calls[0][0].where.AND).toEqual([
      { status: 'PUBLISHED', startAt: { gte: expect.any(Date) } },
      {
        startAt: {
          gte: new Date('2030-01-31T17:00:00Z'),
          lt: new Date('2030-02-02T17:00:00Z'),
        },
        ticketTypes: { some: { priceVnd: { lte: 100_000n } } },
      },
    ]);
    expect(findOne).toHaveBeenCalledTimes(1);
    expect(findOne).toHaveBeenCalledWith(eventId);
  });

  it('uses semantic scores for a paraphrase and ignores stale embeddings', async () => {
    const entry = supportEntries('en').find(
      ({ id }) => id === 'pendingPayment',
    )!;
    findMany.mockResolvedValue([
      {
        key: entry.key,
        vector: [1, 0],
        contentHash: contentHash(embeddingText(entry)),
        model: embeddingProfile,
      },
    ]);
    embed.mockResolvedValue([1, 0]);
    expect((await knowledge.rank([entry], 'resume remittance'))[0]?.id).toBe(
      'pendingPayment',
    );
    expect(findMany).toHaveBeenCalledWith({
      where: { key: { in: [entry.key] }, model: embeddingProfile },
    });
    expect(embed).toHaveBeenCalledWith('resume remittance', undefined);
    findMany.mockResolvedValue([
      {
        key: entry.key,
        vector: [1, 0],
        contentHash: 'stale',
        model: embeddingProfile,
      },
    ]);
    expect(await knowledge.rank([entry], 'resume remittance')).toEqual([]);
  });

  it('includes only a currently published event for event-specific policy questions', async () => {
    publicEvents
      .mockResolvedValueOnce([
        {
          id: eventId,
          title: 'Concert',
          city: 'Hanoi',
          venue: 'Park',
          category: 'MUSIC',
          description:
            'Refunds are handled by the organizer if the show is cancelled.',
        },
      ])
      .mockResolvedValueOnce([]);
    expect(
      (await knowledge.search('cancellation refunds', 'en', eventId))[0],
    ).toMatchObject({ kind: 'event', id: eventId });
    expect(
      await knowledge.search('cancellation refunds', 'en', eventId),
    ).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ kind: 'event' })]),
    );
  });
});
