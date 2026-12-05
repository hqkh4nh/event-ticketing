import { ConfigService } from '@nestjs/config';

import type { PrismaService } from '../../src/prisma/prisma.service';
import type { TicketEmailService } from '../../src/modules/mail/ticket-email.service';
import type { NotificationsService } from '../../src/modules/notifications/notifications.service';
import { OrdersService } from '../../src/modules/orders/orders.service';
import type { TicketsService } from '../../src/modules/tickets/tickets.service';

describe('quote validation at checkout', () => {
  const create = jest.fn();
  const findUnique = jest.fn();
  const transaction = {
    $queryRaw: jest.fn(),
    event: { findUnique },
    ticketType: { findMany: jest.fn() },
    orderItem: { groupBy: jest.fn() },
    order: { create, findUnique: jest.fn() },
  };
  const prisma = {
    $transaction: (run: (tx: typeof transaction) => unknown) =>
      run(transaction),
  } as unknown as PrismaService;
  const service = new OrdersService(
    prisma,
    {} as TicketsService,
    {} as NotificationsService,
    {} as TicketEmailService,
    new ConfigService(),
  );
  const body = {
    eventId: '019b0001-0000-7000-8000-000000000001',
    items: [
      { ticketTypeId: '019b0002-0000-7000-8000-000000000001', quantity: 2 },
    ],
    clientRequestId: 'checkout-quote',
    expectedTotalVnd: 200_000,
  };

  beforeEach(() => {
    jest.resetAllMocks();
    findUnique.mockResolvedValue({
      status: 'PUBLISHED',
      startAt: new Date(Date.now() + 60_000),
    });
    transaction.ticketType.findMany.mockResolvedValue([
      { id: body.items[0].ticketTypeId, priceVnd: 130_000n, quantityTotal: 10 },
    ]);
    transaction.orderItem.groupBy.mockResolvedValue([]);
  });

  it('rejects a changed price before holding inventory', async () => {
    await expect(service.create('buyer', body)).rejects.toMatchObject({
      response: { code: 'ORDER_PRICE_CHANGED' },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a quote for an event that has started', async () => {
    findUnique.mockResolvedValue({ status: 'PUBLISHED', startAt: new Date(0) });
    await expect(service.create('buyer', body)).rejects.toMatchObject({
      response: { code: 'EVENT_NOT_PURCHASABLE' },
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('checks current availability under the existing checkout lock', async () => {
    transaction.orderItem.groupBy.mockResolvedValue([
      { ticketTypeId: body.items[0].ticketTypeId, _sum: { quantity: 9 } },
    ]);
    await expect(
      service.create('buyer', { ...body, expectedTotalVnd: 260_000 }),
    ).rejects.toMatchObject({
      response: { code: 'SOLD_OUT' },
    });
    expect(create).not.toHaveBeenCalled();
  });
});
