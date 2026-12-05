import type { components } from '@/lib/api/schema';

import { apiFetch } from './client';

export type OrderResponse = components['schemas']['OrderResponseDto'];
export type IssuedTicket = components['schemas']['IssuedTicketDto'];
export type PaymentInfo = components['schemas']['PaymentInfoDto'];
export type MyTicket = components['schemas']['MyTicketDto'];
export type CreateOrderBody = components['schemas']['CreateOrderDto'];

export const ordersKeys = {
  all: ['orders'] as const,
  pending: () => [...ordersKeys.all, 'pending'] as const,
  detail: (id: string) => [...ordersKeys.all, 'detail', id] as const,
};

export const ticketsKeys = {
  all: ['tickets'] as const,
  mine: () => [...ticketsKeys.all, 'mine'] as const,
};

/** Provides an idempotency key for one confirmed ticket selection. */
export function newOrderRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createOrder(body: CreateOrderBody): Promise<OrderResponse> {
  return apiFetch<OrderResponse>('/orders', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function getOrder(id: string): Promise<OrderResponse> {
  return apiFetch<OrderResponse>(`/orders/${encodeURIComponent(id)}`);
}

export function getPendingOrders(): Promise<OrderResponse[]> {
  return apiFetch<OrderResponse[]>('/orders/pending');
}

export function cancelPendingOrder(id: string): Promise<void> {
  return apiFetch<void>(`/orders/${encodeURIComponent(id)}/cancel`, {
    method: 'POST',
  });
}

export function getMyTickets(): Promise<MyTicket[]> {
  return apiFetch<MyTicket[]>('/me/tickets');
}
