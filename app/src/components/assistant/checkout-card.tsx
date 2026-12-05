import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Href } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { TicketTypeRow } from '@/components/event/ticket-type-row';
import { Button } from '@/components/ui/button';
import { NumericText } from '@/components/ui/numeric-text';
import type { AssistantAction } from '@/lib/api/assistant';
import { ApiError } from '@/lib/api/client';
import { toUserMessage } from '@/lib/api/error-message';
import { eventsKeys, getEvent } from '@/lib/api/events';
import {
  createOrder,
  ordersKeys,
  ticketsKeys,
  type CreateOrderBody,
} from '@/lib/api/orders';
import { formatVndAmount } from '@/lib/format';
import { useAssistantSession } from '@/stores/assistant-session';
import { useAuthStore } from '@/stores/auth-store';

export function CheckoutCard({
  eventId,
  title,
  selection,
  onClose,
  onNavigate,
  turnId,
}: {
  turnId: number;
  eventId: string;
  title: string;
  selection?: AssistantAction['selection'];
  onClose?: () => void;
  onNavigate: (href: Href) => void;
}) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id);
  const checkoutKey = `${turnId}:${eventId}`;
  const booking = useAssistantSession((state) =>
    state.userId === userId ? state.checkouts[checkoutKey] : undefined,
  );
  const openedOrderId = booking?.orderId;
  const pending = !!booking?.pending;
  const quantities = booking?.quantities ??
    (selection ? { [selection.ticketTypeId]: selection.quantity } : {});
  const setQuantities = (next: Record<string, number>) => {
    if (userId) useAssistantSession.getState().setCheckoutQuantities(userId, checkoutKey, next);
  };
  const [error, setError] = useState<unknown>();
  const query = useQuery({
    queryKey: eventsKeys.detail(eventId),
    queryFn: () => getEvent(eventId),
    enabled: !openedOrderId,
    refetchOnMount: 'always',
  });
  const event = query.data;
  const tickets = event?.ticketTypes ?? [];
  const items = tickets.flatMap(({ id, quantityRemaining }) => {
    const quantity = quantities[id] ?? 0;
    return quantity > 0 && quantity <= quantityRemaining
      ? [{ ticketTypeId: id, quantity }]
      : [];
  });
  const invalidSelection = Object.entries(quantities).some(
    ([id, quantity]) =>
      quantity > 0 && !items.some((item) => item.ticketTypeId === id),
  );
  const total = tickets.reduce((sum, ticket) => {
    const item = items.find(({ ticketTypeId }) => ticketTypeId === ticket.id);
    return sum + ticket.priceVnd * (item?.quantity ?? 0);
  }, 0);
  const cart = JSON.stringify([
    total,
    items.map(({ ticketTypeId, quantity }) => [ticketTypeId, quantity]).sort(),
  ]);
  const eventAvailable = !!event && Date.parse(event.startAt) > Date.now();
  const orderMutation = useMutation({
    mutationFn: createOrder,
    onSuccess: (order) => {
      if (!userId || useAuthStore.getState().user?.id !== userId) return;
      useAssistantSession
        .getState()
        .settleCheckout(userId, checkoutKey, order.id);
      queryClient.setQueryData(ordersKeys.detail(order.id), order);
      void queryClient.invalidateQueries({ queryKey: ordersKeys.pending() });
      void queryClient.invalidateQueries({ queryKey: ticketsKeys.mine() });
      void queryClient.invalidateQueries({
        queryKey: eventsKeys.detail(eventId),
      });
      onNavigate({ pathname: '/order/[id]', params: { id: order.id } });
    },
    onError: (failure) => {
      if (userId)
        useAssistantSession.getState().settleCheckout(userId, checkoutKey);
      setError(failure);
      if (
        failure instanceof ApiError &&
        ['SOLD_OUT', 'ORDER_PRICE_CHANGED', 'EVENT_NOT_PURCHASABLE'].includes(
          failure.code,
        )
      ) {
        void query.refetch();
      }
    },
  });

  const checkout = () => {
    if (pending || !userId) return;
    if (
      !eventAvailable ||
      invalidSelection ||
      !items.length ||
      query.isFetching ||
      !Number.isSafeInteger(total)
    )
      return;
    const clientRequestId = useAssistantSession
      .getState()
      .beginCheckout(userId, checkoutKey, cart);
    if (!clientRequestId) return;
    setError(undefined);
    const body: CreateOrderBody = {
      eventId,
      items,
      expectedTotalVnd: total,
      clientRequestId,
    };
    orderMutation.mutate(body);
  };

  if (openedOrderId) {
    return (
      <Button
        variant="outline"
        label={t('assistant.viewOrder')}
        onPress={() =>
          onNavigate({
            pathname: '/order/[id]',
            params: { id: openedOrderId },
          })
        }
      />
    );
  }

  return (
    <View className="gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
      <View className="flex-row flex-wrap items-start justify-between gap-2">
        <View className="min-w-0 flex-1 gap-1">
          <Text
            accessibilityRole="header"
            className="font-semibold text-body-lg text-on-surface"
          >
            {t('event.chooseTickets')}
          </Text>
          <Text className="font-sans text-label-md text-on-surface-variant">
            {event?.title ?? title}
          </Text>
        </View>
        {onClose ? (
          <Button
            variant="ghost"
            label={t('common.cancel')}
            disabled={pending}
            onPress={onClose}
          />
        ) : null}
      </View>
      {query.isPending ? (
        <Text
          accessibilityLiveRegion="polite"
          className="font-sans text-body-md text-on-surface-variant"
        >
          {t('assistant.checkoutLoading')}
        </Text>
      ) : null}
      {query.isError ? (
        <View className="gap-2">
          <Text
            accessibilityRole="alert"
            className="font-sans text-body-md text-status-danger-fg"
          >
            {toUserMessage(query.error, t)}
          </Text>
          <Button
            variant="outline"
            label={t('common.retry')}
            onPress={() => void query.refetch()}
          />
        </View>
      ) : null}
      {event && !eventAvailable ? (
        <Text
          accessibilityRole="alert"
          className="font-sans text-body-md text-status-danger-fg"
        >
          {t('api.error.EVENT_NOT_PURCHASABLE')}
        </Text>
      ) : null}
      {eventAvailable ? (
        <>
          <View className="gap-2">
            {tickets.map((ticket) => (
              <TicketTypeRow
                key={ticket.id}
                ticketType={ticket}
                compact
                quantity={Math.min(
                  quantities[ticket.id] ?? 0,
                  ticket.quantityRemaining,
                )}
                disabled={pending}
                onChange={(quantity) => {
                  setError(undefined);
                  setQuantities({
                    ...quantities,
                    [ticket.id]: quantity,
                  });
                }}
              />
            ))}
            {!tickets.some((ticket) => ticket.quantityRemaining > 0) ? (
              <Text className="font-sans text-body-md text-on-surface-variant">
                {t('event.soldOut')}
              </Text>
            ) : null}
          </View>
          {invalidSelection ? (
            <View className="gap-2">
              <Text
                accessibilityRole="alert"
                className="font-sans text-label-md text-status-danger-fg"
              >
                {t('assistant.selectionUnavailable')}
              </Text>
              <Button
                variant="outline"
                label={t('assistant.clearSelection')}
                onPress={() => {
                  setQuantities({});
                  setError(undefined);
                }}
              />
            </View>
          ) : null}
          <View className="flex-row items-center justify-between gap-2 border-t border-outline-variant pt-3">
            <Text className="font-sans text-label-md text-on-surface-variant">
              {t('event.total')}
            </Text>
            <NumericText className="font-semibold text-body-lg text-on-surface">
              {t('event.price', {
                price: formatVndAmount(total, i18n.language),
              })}
            </NumericText>
          </View>
          {error ? (
            <View className="gap-2">
              <Text
                accessibilityRole="alert"
                className="font-sans text-body-md text-status-danger-fg"
              >
                {toUserMessage(error, t)}
              </Text>
              {error instanceof ApiError &&
              error.code === 'PENDING_ORDER_LIMIT_REACHED' ? (
                <Button
                  variant="outline"
                  label={t('order.viewPendingOrders')}
                  onPress={() => onNavigate('/tickets')}
                />
              ) : null}
            </View>
          ) : null}
          <Button
            label={t(
              total === 0 && items.length
                ? 'assistant.claimTickets'
                : 'assistant.checkout',
            )}
            disabled={
              !items.length ||
              invalidSelection ||
              query.isFetching ||
              query.isError ||
              !Number.isSafeInteger(total)
            }
            loading={pending}
            onPress={checkout}
          />
        </>
      ) : null}
    </View>
  );
}
