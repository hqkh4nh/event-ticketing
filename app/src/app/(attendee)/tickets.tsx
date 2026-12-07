import { MaterialIcons } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as MediaLibrary from 'expo-media-library';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ViewShot, { type ViewShotRef } from 'react-native-view-shot';

import { AdmissionTicket, TicketArtwork } from '@/components/ticket/admission-ticket';
import { PendingOrderCarousel } from '@/components/ticket/pending-order-carousel';
import { TicketImageCard } from '@/components/ticket/ticket-image-card';
import { TicketStatusBadge } from '@/components/ticket/ticket-status-badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { DESKTOP_BREAKPOINT } from '@/constants/breakpoints';
import { themes } from '@/design/themes';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTokens } from '@/hooks/use-tokens';
import { eventsKeys, listEvents } from '@/lib/api/events';
import { toUserMessage } from '@/lib/api/error-message';
import {
  cancelPendingOrder,
  getMyTickets,
  getPendingOrders,
  ordersKeys,
  ticketsKeys,
  type MyTicket,
  type OrderResponse,
} from '@/lib/api/orders';
import { formatDayMonth } from '@/lib/format';

type SaveFeedback = 'success' | 'permission' | 'error' | null;
type TicketFilter = 'ALL' | MyTicket['status'];

const FILTERS: {
  value: TicketFilter;
  label: 'all' | 'purchased' | 'used' | 'cancelled';
}[] = [
  { value: 'ALL', label: 'all' },
  { value: 'ISSUED', label: 'purchased' },
  { value: 'USED', label: 'used' },
  { value: 'VOID', label: 'cancelled' },
];

function normalizeEventTitle(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLocaleLowerCase()
    .trim();
}

export default function TicketsScreen() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const web = Platform.OS === 'web';
  const split = web && width >= DESKTOP_BREAKPOINT;
  const [selectedTicketId, setSelectedTicketId] = useState<string>();
  const rowRefs = useRef(new Map<string, ViewInstance>());
  const backRef = useRef<ViewInstance>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const colorScheme = useColorScheme() ?? 'light';
  const tokens = useTokens();
  const queryClient = useQueryClient();
  const [active, setActive] = useState<MyTicket | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<TicketFilter>('ALL');
  const [now, setNow] = useState(() => Date.now());
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<SaveFeedback>(null);
  const [cancelTarget, setCancelTarget] = useState<OrderResponse | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const ticketImageRef = useRef<ViewShotRef>(null);
  const previousPendingIds = useRef<string | null>(null);
  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions({
    writeOnly: true,
    granularPermissions: [],
  });

  const pendingOrdersQuery = useQuery({
    queryKey: ordersKeys.pending(),
    queryFn: getPendingOrders,
    refetchInterval: (pendingQuery) =>
      pendingQuery.state.data?.length ? 4000 : false,
  });

  const ticketsQuery = useQuery({
    queryKey: ticketsKeys.mine(),
    queryFn: getMyTickets,
  });

  const artworkQuery = useQuery({
    queryKey: eventsKeys.list(),
    queryFn: () => listEvents(),
    enabled: web && Boolean(ticketsQuery.data?.length),
  });
  const artwork = useMemo(() => new Map(artworkQuery.data?.map(event => [event.id, event.coverImageUrl])), [artworkQuery.data]);

  const cancelOrder = useMutation({
    mutationFn: cancelPendingOrder,
    onSuccess: (_, orderId) => {
      queryClient.setQueryData<OrderResponse[]>(
        ordersKeys.pending(),
        (current) => current?.filter((order) => order.id !== orderId),
      );
      queryClient.setQueryData<OrderResponse>(
        ordersKeys.detail(orderId),
        (current) =>
          current
            ? { ...current, status: 'CANCELLED', payment: undefined }
            : current,
      );
      setCancelTarget(null);
      setCancelError(null);
      void queryClient.invalidateQueries({ queryKey: ordersKeys.pending() });
    },
    onError: (error) => {
      setCancelTarget(null);
      setCancelError(toUserMessage(error, t));
      void pendingOrdersQuery.refetch();
    },
  });

  useEffect(() => {
    if (!pendingOrdersQuery.data?.length) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [pendingOrdersQuery.data?.length]);

  useEffect(() => {
    if (!pendingOrdersQuery.data) return;
    const pendingIds = pendingOrdersQuery.data
      .map((order) => order.id)
      .sort()
      .join(':');
    if (
      previousPendingIds.current !== null &&
      previousPendingIds.current !== pendingIds
    ) {
      void queryClient.invalidateQueries({ queryKey: ticketsKeys.mine() });
    }
    previousPendingIds.current = pendingIds;
  }, [pendingOrdersQuery.data, queryClient]);

  const normalizedQuery = normalizeEventTitle(query);
  const tickets = useMemo(() => [...(ticketsQuery.data ?? [])].sort((a, b) => {
    const upcoming = (ticket: MyTicket) =>
      Number(ticket.status === 'ISSUED' && Date.parse(ticket.eventStartAt) >= Date.now());
    return upcoming(b) - upcoming(a);
  }), [ticketsQuery.data]);
  const pendingOrders = useMemo(
    () =>
      (pendingOrdersQuery.data ?? []).filter(
        (order) => order.payment && new Date(order.payment.expiresAt).getTime() > now,
      ),
    [now, pendingOrdersQuery.data],
  );
  const matchingPendingOrders = useMemo(
    () =>
      pendingOrders.filter((order) =>
        normalizeEventTitle(order.event.title).includes(normalizedQuery),
      ),
    [normalizedQuery, pendingOrders],
  );
  const matchingTickets = useMemo(
    () =>
      tickets.filter((ticket) =>
        normalizeEventTitle(ticket.eventTitle).includes(normalizedQuery),
      ),
    [normalizedQuery, tickets],
  );
  const filteredTickets = useMemo(
    () =>
      filter === 'ALL'
        ? matchingTickets
        : matchingTickets.filter((ticket) => ticket.status === filter),
    [filter, matchingTickets],
  );

  const selected = filteredTickets.find(ticket => ticket.id === selectedTicketId) ?? filteredTickets[0];
  const mobileDetail = web && !split && active ? tickets.find(ticket => ticket.id === active.id) : undefined;

  useEffect(() => {
    if (mobileDetail) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      backRef.current?.focus();
    }
  }, [mobileDetail]);

  function openTicket(ticket: MyTicket) {
    if (split) {
      setSelectedTicketId(ticket.id);
      return;
    }
    setSaveFeedback(null);
    setActive(ticket);
  }

  function closeTicket() {
    if (isSaving) return;
    setSaveFeedback(null);
    setActive(null);
    if (mobileDetail) requestAnimationFrame(() => rowRefs.current.get(mobileDetail.id)?.focus());
  }

  async function saveTicketImage() {
    if (isSaving) return;
    if (Platform.OS === 'web') {
      setSaveFeedback('error');
      return;
    }

    setIsSaving(true);
    setSaveFeedback(null);

    try {
      const permission = mediaPermission?.granted
        ? mediaPermission
        : await requestMediaPermission();
      if (!permission.granted) {
        setSaveFeedback('permission');
        return;
      }

      const uri = await ticketImageRef.current?.capture?.();
      if (!uri) throw new Error('Ticket image capture returned no file.');

      await MediaLibrary.Asset.create(uri);
      setSaveFeedback('success');
    } catch {
      setSaveFeedback('error');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <View className="flex-1 bg-surface">
      <ScrollView
        ref={scrollRef}
        className={split ? 'w-full max-w-wide flex-1 self-center' : 'w-full max-w-content flex-1 self-center'}
        contentContainerClassName="gap-4 px-container-padding"
        contentContainerStyle={{ paddingTop: insets.top + (split ? 32 : 20), paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {mobileDetail ? (
          <Pressable ref={backRef} accessibilityRole="button" onPress={closeTicket} className="min-h-11 flex-row items-center gap-2 self-start">
            <MaterialIcons name="arrow-back" size={19} className="text-icon-default" />
            <Text className="font-semibold text-label-md text-primary">{t('tickets.backToList')}</Text>
          </Pressable>
        ) : (
          <Text accessibilityRole="header" className={split ? 'font-display text-display-xl text-on-surface' : 'font-display text-display-lg text-on-surface'}>{t('tabs.tickets')}</Text>
        )}
        <View className={split ? 'flex-row items-start gap-7' : 'gap-4'}>
          <View className={mobileDetail ? 'hidden' : split ? 'min-w-0 flex-[0.88] gap-4' : 'gap-4'}>
            <View nativeID="input-frame-wallet" className="h-touch-target-min flex-row items-center gap-2 rounded-ctl border border-outline bg-surface-container-lowest px-4">
              <MaterialIcons name="search" size={20} className="text-on-surface-variant" />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t('tickets.searchPlaceholder')}
                placeholderTextColor={tokens['on-surface-variant']}
                accessibilityLabel={t('tickets.searchPlaceholder')}
                returnKeyType="search"
                textAlignVertical="center"
                className="h-full min-w-0 flex-1 py-0 font-sans text-body-md text-on-surface"
              />
              {query ? (
                <Pressable
                  accessibilityLabel={t('tickets.clearSearch')}
                  accessibilityRole="button"
                  className="h-9 w-9 items-center justify-center rounded-full active:bg-surface-container-high"
                  onPress={() => setQuery('')}
                >
                  <MaterialIcons name="close" size={20} className="text-on-surface-variant" />
                </Pressable>
              ) : null}
            </View>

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
                <Pressable
                  accessibilityLabel={t('tickets.close')}
                  accessibilityRole="button"
                  className="h-8 w-8 items-center justify-center rounded-full active:bg-error/10"
                  onPress={() => setCancelError(null)}
                >
                  <MaterialIcons
                    name="close"
                    size={18}
                    className="text-status-danger-icon"
                  />
                </Pressable>
              </View>
            ) : null}

            {pendingOrdersQuery.isPending ? (
              <View className="items-center gap-2 py-4">
                <ActivityIndicator className="text-icon-default" />
                <Text className="font-sans text-label-md text-on-surface-variant">
                  {t('tickets.pending.loading')}
                </Text>
              </View>
            ) : pendingOrdersQuery.isError ? (
              <View className="gap-3 rounded-xl border border-error/30 bg-status-danger-bg p-4">
                <View className="flex-row items-start gap-2">
                  <MaterialIcons name="cloud-off" size={20} className="text-status-danger-icon" />
                  <View className="min-w-0 flex-1 gap-1">
                    <Text className="font-semibold text-body-md text-status-danger-fg">
                      {t('tickets.pending.loadErrorTitle')}
                    </Text>
                    <Text className="font-sans text-label-md text-status-danger-fg">
                      {toUserMessage(pendingOrdersQuery.error, t)}
                    </Text>
                  </View>
                </View>
                <Button
                  variant="outline"
                  label={t('common.retry')}
                  onPress={() => void pendingOrdersQuery.refetch()}
                />
              </View>
            ) : matchingPendingOrders.length ? (
              <PendingOrderCarousel
                orders={matchingPendingOrders}
                now={now}
                onContinue={(order) =>
                  router.push({
                    pathname: '/order/[id]',
                    params: { id: order.id },
                  })
                }
                onCancel={(order) => {
                  setCancelError(null);
                  setCancelTarget(order);
                }}
              />
            ) : null}

            <ScrollView
              horizontal
              contentContainerClassName="gap-2 border-b border-outline-variant sm:gap-4"
              showsHorizontalScrollIndicator={false}
            >
              {FILTERS.map((item) => {
                const selected = filter === item.value;
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    aria-pressed={selected}
                    className={[
                      'h-touch-target-min min-w-11 items-center justify-center border-b-2 px-1',
                      selected
                        ? 'border-primary'
                        : 'border-transparent',
                    ].join(' ')}
                    onPress={() => setFilter(item.value)}
                  >
                    <Text
                      className={[
                        'font-semibold text-label-md',
                        selected ? 'text-on-surface' : 'text-on-surface-variant',
                      ].join(' ')}
                    >
                      {t(`tickets.filters.${item.label}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {ticketsQuery.isPending ? (
              <View className="items-center py-8">
                <ActivityIndicator className="text-icon-default" />
              </View>
            ) : ticketsQuery.isError ? (
              <EmptyState
                icon="cloud-off"
                title={t('tickets.loadErrorTitle')}
                description={toUserMessage(ticketsQuery.error, t)}
                action={
                  <Button
                    label={t('common.retry')}
                    onPress={() => void ticketsQuery.refetch()}
                  />
                }
              />
            ) : filteredTickets.length ? (
              <View>
                <Text className="pb-2 font-sans text-xs text-on-surface-variant">{t('order.yourTickets', { count: filteredTickets.length })}</Text>
                {filteredTickets.map((ticket) => {
                  const isSelected = split && ticket.id === selected?.id;
                  const label = ticket.status === 'ISSUED' ? t('tickets.openQrForEvent', { event: ticket.eventTitle }) : t('tickets.detailsForEvent', { event: ticket.eventTitle });
                  return (
                    <Pressable
                      key={ticket.id}
                      ref={(node) => { if (node) rowRefs.current.set(ticket.id, node); else rowRefs.current.delete(ticket.id); }}
                      accessibilityLabel={`${label}, ${ticket.ticketTypeName}, ${ticket.code}`}
                      accessibilityRole="button"
                      accessibilityState={split ? { selected: isSelected } : undefined}
                        aria-pressed={split ? isSelected : undefined}
                      onPress={() => openTicket(ticket)}
                      className={`min-h-[84px] flex-row items-center gap-2.5 rounded-ctl border px-2.5 py-3 active:bg-surface-container ${isSelected ? 'border-primary bg-control-selected-bg' : 'border-transparent border-b-outline-variant'}`}
                    >
                      <TicketArtwork uri={artwork.get(ticket.eventId)} date={ticket.eventStartAt} thumbnail />
                      <View className="min-w-0 flex-1 gap-0.5">
                        <Text className="font-semibold text-label-md text-on-surface">{ticket.eventTitle}</Text>
                        <Text className="font-sans text-xs text-on-surface-variant">{formatDayMonth(ticket.eventStartAt, i18n.language)} {' · '} {ticket.ticketTypeName}</Text>
                        <Text className="font-mono text-xs text-on-surface-variant">{ticket.code}</Text>
                      </View>
                      <View className="max-w-[28%]">
                        <TicketStatusBadge status={ticket.status} label={t(`tickets.status.${ticket.status.toLowerCase()}`)} quiet />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ) : normalizedQuery && matchingPendingOrders.length === 0 ? (
              <EmptyState
                icon="search-off"
                title={t('tickets.noResultsTitle')}
                description={t('tickets.noResultsDescription')}
              />
            ) : normalizedQuery ? null : tickets.length === 0 && pendingOrders.length ? null : tickets.length === 0 ? (
              <EmptyState
                icon="confirmation-number"
                title={t('tickets.emptyTitle')}
                description={t('tickets.emptyDescription')}
                action={
                  <Button
                    variant="outline"
                    label={t('tickets.emptyAction')}
                    onPress={() => router.replace('/')}
                  />
                }
              />
            ) : (
              <EmptyState
                icon="filter-list-off"
                title={t('tickets.filterEmptyTitle')}
                description={t('tickets.filterEmptyDescription')}
              />
            )}
          </View>
          {split && selected ? (
            <View className="min-w-0 flex-[1.42]">
              <AdmissionTicket ticket={selected} poster={artwork.get(selected.eventId)} split />
            </View>
          ) : null}
          {mobileDetail ? <AdmissionTicket ticket={mobileDetail} poster={artwork.get(mobileDetail.eventId)} /> : null}
        </View>
      </ScrollView>

      <Modal
        visible={!web && active !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeTicket}
      >
        <View className="flex-1 items-center justify-center px-container-padding py-6">
          <Pressable
            accessibilityLabel={t('tickets.close')}
            accessibilityRole="button"
            className="absolute inset-0 bg-media-overlay/60"
            disabled={isSaving}
            onPress={closeTicket}
          />

          {active ? (
            <View
              accessibilityViewIsModal
              className="w-full overflow-hidden rounded-xl border border-outline-variant bg-surface"
              style={[themes[colorScheme], { maxWidth: 440, maxHeight: '92%' }]}
            >
              <View className="min-h-touch-target-min flex-row items-center justify-between border-b border-outline-variant px-4 py-2">
                <Text className="font-semibold text-body-lg text-on-surface">
                  {t('tickets.detailTitle')}
                </Text>
                <Pressable
                  accessibilityLabel={t('tickets.close')}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: isSaving }}
                  className="h-touch-target-min w-touch-target-min items-center justify-center rounded-full active:bg-surface-container-high"
                  disabled={isSaving}
                  onPress={closeTicket}
                >
                  <MaterialIcons name="close" size={24} className="text-on-surface" />
                </Pressable>
              </View>

              <ScrollView
                contentContainerClassName="gap-4 p-4"
                showsVerticalScrollIndicator={false}
              >
                <ViewShot
                  ref={ticketImageRef}
                  options={{ format: 'png', quality: 1, result: 'tmpfile' }}
                  style={{ width: '100%' }}
                >
                  <TicketImageCard ticket={active} />
                </ViewShot>

                {saveFeedback ? (
                  <View
                    accessibilityLiveRegion="polite"
                    accessibilityRole="alert"
                    className={[
                      'flex-row items-start gap-2 rounded-lg p-3',
                      saveFeedback === 'success' ? 'bg-status-success-bg' : 'bg-status-danger-bg',
                    ].join(' ')}
                  >
                    <MaterialIcons
                      name={saveFeedback === 'success' ? 'check-circle' : 'error-outline'}
                      size={20}
                      className={
                        saveFeedback === 'success' ? 'text-status-success-fg' : 'text-status-danger-fg'
                      }
                    />
                    <View className="min-w-0 flex-1 gap-1">
                      <Text
                        className={[
                          'font-sans text-label-md',
                          saveFeedback === 'success'
                            ? 'text-status-success-fg'
                            : 'text-status-danger-fg',
                        ].join(' ')}
                      >
                        {t(`tickets.saveFeedback.${saveFeedback}`)}
                      </Text>
                      {saveFeedback === 'permission' ? (
                        <Pressable
                          accessibilityRole="button"
                          className="self-start py-1"
                          onPress={() => void Linking.openSettings()}
                        >
                          <Text className="font-semibold text-label-md text-status-danger-fg underline">
                            {t('tickets.openSettings')}
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                ) : null}

                <View className="gap-3">
                  <Button
                    icon="download"
                    label={t('tickets.saveImage')}
                    loading={isSaving}
                    onPress={() => void saveTicketImage()}
                  />
                  <Button
                    variant="outline"
                    label={t('tickets.close')}
                    disabled={isSaving}
                    onPress={closeTicket}
                  />
                </View>
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>

      <ConfirmDialog
        visible={cancelTarget !== null}
        icon="cancel"
        title={t('order.cancelConfirmTitle')}
        description={t('order.cancelConfirmDescription', {
          eventTitle: cancelTarget?.event.title ?? '',
        })}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('order.cancelPending')}
        loading={cancelOrder.isPending}
        onCancel={() => {
          if (!cancelOrder.isPending) setCancelTarget(null);
        }}
        onConfirm={() => {
          if (cancelTarget) cancelOrder.mutate(cancelTarget.id);
        }}
      />
    </View>
  );
}
