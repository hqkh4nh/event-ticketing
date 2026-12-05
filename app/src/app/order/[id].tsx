import { MaterialIcons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AssistantEntry } from '@/components/assistant/assistant-entry';
import { TicketQr } from '@/components/ticket/ticket-qr';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { NumericText } from '@/components/ui/numeric-text';
import { useTokens } from '@/hooks/use-tokens';
import { toUserMessage } from '@/lib/api/error-message';
import {
  cancelPendingOrder,
  getOrder,
  ordersKeys,
  ticketsKeys,
  type OrderResponse,
} from '@/lib/api/orders';
import { formatCountdown, formatDateTime, formatVndAmount } from '@/lib/format';

export default function OrderScreen() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [leaveConfirmVisible, setLeaveConfirmVisible] = useState(false);
  const [cancelConfirmVisible, setCancelConfirmVisible] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const orderId = Array.isArray(params.id) ? params.id[0] : (params.id ?? '');

  const orderQuery = useQuery({
    queryKey: ordersKeys.detail(orderId),
    queryFn: () => getOrder(orderId),
    enabled: orderId.length > 0,
    // Poll while awaiting payment so the screen flips to tickets on its own.
    refetchInterval: (query) =>
      query.state.data?.status === 'PENDING' ? 4000 : false,
    // Keep polling even when the tab is backgrounded (the buyer is in their
    // banking app), otherwise the flip to PAID only lands on window refocus.
    refetchIntervalInBackground: true,
  });
  const order = orderQuery.data;

  const cancelOrder = useMutation({
    mutationFn: () => cancelPendingOrder(orderId),
    onSuccess: () => {
      queryClient.setQueryData<OrderResponse[]>(
        ordersKeys.pending(),
        (current) => current?.filter((item) => item.id !== orderId),
      );
      queryClient.setQueryData<OrderResponse>(
        ordersKeys.detail(orderId),
        (current) =>
          current
            ? { ...current, status: 'CANCELLED', payment: undefined }
            : current,
      );
      setCancelConfirmVisible(false);
      setCancelError(null);
      void queryClient.invalidateQueries({ queryKey: ordersKeys.pending() });
      router.replace('/tickets');
    },
    onError: (error) => {
      setCancelConfirmVisible(false);
      setCancelError(toUserMessage(error, t));
      void orderQuery.refetch();
    },
  });

  useEffect(() => {
    if (order?.status !== 'PAID') return;
    void queryClient.invalidateQueries({ queryKey: ordersKeys.pending() });
    void queryClient.invalidateQueries({ queryKey: ticketsKeys.mine() });
  }, [order?.status, queryClient]);

  // Tick once a second to drive the payment countdown.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (order?.status !== 'PENDING') return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [order?.status]);

  if (orderQuery.isPending && orderId) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator className="text-icon-default" />
      </View>
    );
  }

  if (orderQuery.isError || !order) {
    return (
      <View className="flex-1 justify-center bg-surface">
        <EmptyState
          icon="cloud-off"
          title={t('order.loadErrorTitle')}
          description={toUserMessage(orderQuery.error, t)}
          action={
            <Button label={t('tickets.emptyAction')} onPress={() => router.replace('/')} />
          }
        />
      </View>
    );
  }

  const remainingMs = order.payment
    ? new Date(order.payment.expiresAt).getTime() - now
    : 0;
  const isCancelled = order.status === 'CANCELLED';
  const isExpired =
    order.status === 'EXPIRED' ||
    (order.status === 'PENDING' && remainingMs <= 0);

  const body =
    order.status === 'PENDING' && !isExpired ? (
      <PendingPayment
        order={order}
        remainingMs={remainingMs}
        onCancel={() => {
          setCancelError(null);
          setCancelConfirmVisible(true);
        }}
      />
    ) : isCancelled ? (
      <CancelledOrder eventId={order.event.id} />
    ) : isExpired ? (
      <ExpiredOrder eventId={order.event.id} />
    ) : (
      <PaidOrder order={order} />
    );

  return (
    <View className="flex-1 bg-surface">
      <ScrollView
        className="w-full max-w-content flex-1 self-center"
        contentContainerClassName="px-container-padding gap-6"
        contentContainerStyle={{
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        {order.status === 'PENDING' && !isExpired ? (
          <Pressable
            accessibilityLabel={t('order.leave')}
            accessibilityRole="button"
            className="h-touch-target-min w-touch-target-min self-end items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest active:scale-95 active:bg-surface-container-high"
            onPress={() => setLeaveConfirmVisible(true)}
          >
            <MaterialIcons name="close" size={24} className="text-on-surface" />
          </Pressable>
        ) : null}
        <EventSummary order={order} />
        <AssistantEntry eventId={order.event.id} orderId={order.id} contextTitle={order.event.title} />
        {cancelError ? (
          <View
            accessibilityRole="alert"
            className="flex-row items-start gap-2 rounded-lg bg-status-danger-bg p-3"
          >
            <MaterialIcons
              name="error-outline"
              size={20}
              className="text-status-danger-icon"
            />
            <Text className="min-w-0 flex-1 font-sans text-label-md text-status-danger-fg">
              {cancelError}
            </Text>
          </View>
        ) : null}
        {body}
      </ScrollView>

      <ConfirmDialog
        visible={leaveConfirmVisible}
        title={t('order.leaveConfirmTitle')}
        description={t('order.leaveConfirmDescription')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('order.leave')}
        icon="schedule"
        tone="primary"
        onCancel={() => setLeaveConfirmVisible(false)}
        onConfirm={() => {
          setLeaveConfirmVisible(false);
          router.replace('/tickets');
        }}
      />
      <ConfirmDialog
        visible={cancelConfirmVisible}
        title={t('order.cancelConfirmTitle')}
        description={t('order.cancelConfirmDescription', {
          eventTitle: order.event.title,
        })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('order.cancelPending')}
        icon="cancel"
        loading={cancelOrder.isPending}
        onCancel={() => {
          if (!cancelOrder.isPending) setCancelConfirmVisible(false);
        }}
        onConfirm={() => cancelOrder.mutate()}
      />
    </View>
  );
}

function EventSummary({ order }: { order: OrderResponse }) {
  const { i18n } = useTranslation();
  return (
    <View className="gap-1 rounded-lg bg-surface-container-low p-4">
      <Text className="font-semibold text-body-lg text-on-surface">{order.event.title}</Text>
      <Text className="font-sans text-label-md text-on-surface-variant">
        {formatDateTime(order.event.startAt, i18n.language)}
      </Text>
      <Text className="font-sans text-label-md text-on-surface-variant">{order.event.venue}</Text>
    </View>
  );
}

function PendingPayment({
  order,
  remainingMs,
  onCancel,
}: {
  order: OrderResponse;
  remainingMs: number;
  onCancel: () => void;
}) {
  const { t, i18n } = useTranslation();
  const tokens = useTokens();
  const payment = order.payment;
  if (!payment) return null;

  return (
    <View className="gap-4">
      <View className="flex-row flex-wrap justify-between gap-2 rounded-ctl bg-status-warning-bg px-4 py-3">
        <View className="flex-row items-center gap-2">
          <ActivityIndicator color={tokens['status-warning-icon']} />
          <Text accessibilityLiveRegion="polite" className="shrink font-medium text-label-md text-status-warning-fg">{t('order.waiting')}</Text>
        </View>
        <NumericText className="font-bold text-label-md text-status-warning-fg">
          {t('order.timeLeft', { time: formatCountdown(remainingMs) })}
        </NumericText>
      </View>
      <View className="gap-2">
        <Text accessibilityRole="header" className="font-display text-display-sm text-on-surface">
          {t('order.payTitle')}
        </Text>
        <Text className="font-sans text-body-md text-on-surface-variant">
          {t('order.payBody')}
        </Text>
      </View>

      <View className="gap-4 rounded-lg border border-outline-variant bg-surface-container-lowest p-4 md:flex-row md:items-center">
        <View className="min-w-0 gap-3 md:flex-1">
          <TransferField label={t('order.amount')} value={String(payment.amountVnd)}
            display={t('event.price', { price: formatVndAmount(payment.amountVnd, i18n.language) })} />
          <View className="gap-1 border-t border-outline-variant pt-3">
            <TransferField label={t('order.transferNote')} value={payment.transferCode} code />
            <Text className="font-sans text-label-md text-on-surface-variant">{t('order.transferNoteHint')}</Text>
          </View>
        </View>
        <View className="self-center rounded-ctl bg-qr-paper p-2">
          <Image source={payment.qrImageUrl} contentFit="contain" style={{ width: 192, height: 192 }} />
        </View>
      </View>
      <Button
        icon="cancel"
        variant="outline"
        label={t('order.cancelPending')}
        onPress={onCancel}
      />
    </View>
  );
}

function TransferField({ label, value, display, code = false }: {
  label: string;
  value: string;
  display?: string;
  code?: boolean;
}) {
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState<'copied' | 'copyUnavailable'>();
  const clipboard = Platform.OS === 'web' ? globalThis.navigator?.clipboard : undefined;

  return (
    <View className="flex-row flex-wrap items-center justify-between gap-2">
      <View className="min-w-0 shrink gap-1">
        <Text className="font-sans text-label-md text-on-surface-variant">{label}</Text>
        <NumericText selectable className={code ? 'font-mono text-body-lg text-on-surface' : 'font-bold text-headline-md text-on-surface'}>
          {display ?? value}
        </NumericText>
        {feedback ? (
          <Text accessibilityLiveRegion="polite" className="font-sans text-label-md text-on-surface-variant">
            {t(`order.${feedback}`)}
          </Text>
        ) : null}
      </View>
      {clipboard ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('order.copyField', { field: label })}
          className="h-12 w-12 items-center justify-center rounded-ctl border border-outline active:bg-surface-container"
          onPress={() => void clipboard.writeText(value).then(
            () => setFeedback('copied'),
            () => setFeedback('copyUnavailable'),
          )}
        >
          <MaterialIcons name="content-copy" size={20} className="text-on-surface" />
        </Pressable>
      ) : null}
    </View>
  );
}

function ExpiredOrder({ eventId }: { eventId: string }) {
  const { t } = useTranslation();
  return (
    <View className="items-center gap-4 pt-6">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-error/10">
        <MaterialIcons name="timer-off" size={40} className="text-error" />
      </View>
      <Text className="text-center font-bold text-headline-md text-on-surface">
        {t('order.expiredTitle')}
      </Text>
      <Text className="text-center font-sans text-body-md text-on-surface-variant">
        {t('order.expiredBody')}
      </Text>
      <View className="w-full gap-3 pt-2">
        <Button
          label={t('order.backToEvent')}
          onPress={() => router.replace({ pathname: '/event/[id]', params: { id: eventId } })}
        />
        <Button variant="outline" label={t('order.backHome')} onPress={() => router.replace('/')} />
      </View>
    </View>
  );
}

function CancelledOrder({ eventId }: { eventId: string }) {
  const { t } = useTranslation();
  return (
    <View className="items-center gap-4 pt-6">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-error/10">
        <MaterialIcons name="cancel" size={40} className="text-status-neutral-icon" />
      </View>
      <Text className="text-center font-bold text-headline-md text-on-surface">
        {t('order.cancelledTitle')}
      </Text>
      <Text className="text-center font-sans text-body-md text-on-surface-variant">
        {t('order.cancelledBody')}
      </Text>
      <View className="w-full gap-3 pt-2">
        <Button
          label={t('order.backToEvent')}
          onPress={() =>
            router.replace({ pathname: '/event/[id]', params: { id: eventId } })
          }
        />
        <Button
          variant="outline"
          label={t('order.backHome')}
          onPress={() => router.replace('/')}
        />
      </View>
    </View>
  );
}

function PaidOrder({ order }: { order: OrderResponse }) {
  const { t } = useTranslation();
  return (
    <>
      <View className="items-center gap-3">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-status-success-bg">
          <MaterialIcons name="check-circle" size={40} className="text-status-success-icon" />
        </View>
        <Text className="text-center font-bold text-headline-md text-on-surface">
          {t('order.confirmedTitle')}
        </Text>
        <Text className="text-center font-sans text-body-md text-on-surface-variant">
          {t('order.confirmedBody')}
        </Text>
      </View>

      <View className="gap-4">
        <Text className="font-semibold text-headline-md text-on-surface">
          {t('order.yourTickets', { count: order.tickets.length })}
        </Text>
        {order.tickets.map((ticket) => (
          <View
            key={ticket.id}
            className="items-center gap-3 rounded-lg border border-outline-variant bg-surface-container-lowest p-4"
          >
            <Text className="font-semibold text-body-lg text-on-surface">
              {ticket.ticketTypeName}
            </Text>
            <TicketQr value={ticket.qrPayload} />
            <Text className="font-sans text-label-sm text-on-surface-variant">{ticket.code}</Text>
          </View>
        ))}
      </View>

      <View className="gap-3">
        <Button label={t('order.viewTickets')} onPress={() => router.replace('/tickets')} />
        <Button variant="outline" label={t('order.backHome')} onPress={() => router.replace('/')} />
      </View>
    </>
  );
}
