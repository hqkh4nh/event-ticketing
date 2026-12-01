import { MaterialIcons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import type { SalesStatistics } from '@/lib/api/statistics';
import { formatVndAmount } from '@/lib/format';

type IconName = keyof typeof MaterialIcons.glyphMap;
export type AdminQueueState =
  | { status: 'pending' }
  | { status: 'error'; onRetry: () => void }
  | { status: 'success'; count: number };

type Queue = {
  icon: IconName;
  title: string;
  description: string;
  state: AdminQueueState;
  onOpen: () => void;
};

function priority(state: AdminQueueState) {
  if (state.status === 'error') return 3;
  if (state.status === 'pending') return 1;
  return state.count > 0 ? 2 : 0;
}

export function AdminActionQueues({
  organizerQueue, eventQueue, paymentQueue, withdrawalQueue, organizerPreview,
  onOpenOrganizers, onOpenEvents, onOpenPayments, onOpenWithdrawals,
}: {
  organizerQueue: AdminQueueState;
  eventQueue: AdminQueueState;
  paymentQueue: AdminQueueState;
  withdrawalQueue: AdminQueueState;
  organizerPreview?: ReactNode;
  onOpenOrganizers: () => void;
  onOpenEvents: () => void;
  onOpenPayments: () => void;
  onOpenWithdrawals: () => void;
}) {
  const { t } = useTranslation();
  const queues: Queue[] = [
    { icon: 'person-add-alt-1', title: t('admin.overview.pendingOrganizerQueueTitle'), description: t('admin.overview.pendingOrganizerQueueDescription'), state: organizerQueue, onOpen: onOpenOrganizers },
    { icon: 'pending-actions', title: t('admin.overview.pendingEventQueueTitle'), description: t('admin.overview.pendingEventQueueDescription'), state: eventQueue, onOpen: onOpenEvents },
    { icon: 'account-balance', title: t('admin.overview.paymentReviewQueueTitle'), description: t('admin.overview.paymentReviewQueueDescription'), state: paymentQueue, onOpen: onOpenPayments },
    { icon: 'account-balance-wallet', title: t('admin.tabs.withdrawals'), description: t('admin.overview.withdrawalQueueDescription'), state: withdrawalQueue, onOpen: onOpenWithdrawals },
  ];
  queues.sort((a, b) => priority(b.state) - priority(a.state));

  return (
    <View nativeID="admin-action-queues" className="overflow-hidden rounded-card border border-outline-variant bg-surface-container-lowest">
      <View className="gap-1 px-4 py-4">
        <Text accessibilityRole="header" className="font-display text-headline-md text-on-surface">{t('admin.overview.actionCenter')}</Text>
        <Text className="font-sans text-label-md text-on-surface-variant">{t('admin.overview.needsActionDescription')}</Text>
      </View>
      {queues.map((queue) => <QueueRow key={queue.icon} {...queue} />)}
      {organizerPreview}
    </View>
  );
}

function QueueRow({ icon, title, description, state, onOpen }: Queue) {
  const { t } = useTranslation();
  const count = state.status === 'success' ? state.count : undefined;
  const active = count !== undefined && count > 0;
  const status = state.status === 'pending' ? t('admin.overview.queueLoading') :
    state.status === 'error' ? t('admin.overview.queueLoadError') :
      active ? description : t('admin.overview.queueClear');
  const tone = state.status === 'error' ? 'text-error' : active ? 'text-status-warning-icon' : 'text-on-surface-variant';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title + ', ' + (active ? count + ', ' + status : status)}
      accessibilityState={{ busy: state.status === 'pending' }}
      onPress={state.status === 'error' ? state.onRetry : onOpen}
      className="min-h-14 flex-row items-center gap-3 border-t border-outline-variant px-4 py-2.5 hover:bg-surface-container active:bg-surface-container-high"
    >
      <View className={'h-9 w-9 items-center justify-center rounded-ctl ' + (active ? 'bg-status-warning-bg' : 'bg-surface-container')}>
        <MaterialIcons name={state.status === 'error' ? 'cloud-off' : icon} size={19} className={tone} />
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-semibold text-body-md text-on-surface">{title}</Text>
        {active || state.status === 'error' ? (
          <Text className="font-sans text-label-sm text-on-surface-variant">{status}</Text>
        ) : null}
      </View>
      {state.status === 'pending' ? <ActivityIndicator className={tone} /> : count !== undefined ? (
        <Text className="min-w-8 text-right font-display text-headline-md text-on-surface">{count}</Text>
      ) : null}
      <MaterialIcons name={state.status === 'error' ? 'refresh' : 'chevron-right'} size={18} className="text-icon-default" />
    </Pressable>
  );
}

export function AdminKpiStrip({ statistics, isPending, errorMessage, onRetry }: {
  statistics?: SalesStatistics;
  isPending: boolean;
  errorMessage?: string;
  onRetry: () => void;
}) {
  const { t, i18n } = useTranslation();
  const number = (value: number) => formatVndAmount(value, i18n.language);
  const summary = statistics?.summary;
  const metrics = [
    { icon: 'account-balance-wallet', label: t('statistics.metrics.revenue'), value: summary && t('event.price', { price: number(summary.paidRevenueVnd) }) },
    { icon: 'confirmation-number', label: t('admin.overview.ticketsIssued'), value: summary && number(summary.ticketsSold) },
    { icon: 'receipt-long', label: t('statistics.metrics.orders'), value: summary && number(summary.paidOrders) },
    { icon: 'event-available', label: t('statistics.metrics.events'), value: summary && number(summary.publishedEvents) },
  ] as const;

  return (
    <View className="gap-2">
      <Text accessibilityRole="header" className="font-semibold text-label-md text-on-surface-variant">{t('admin.overview.platformPulseDescription')}</Text>
      <View accessibilityState={{ busy: isPending }} className="flex-row flex-wrap gap-2.5">
        {metrics.map(({ icon, label, value }, index) => (
          <View key={icon} className={'min-h-24 min-w-[45%] flex-1 justify-between gap-2 rounded-card border border-outline-variant px-3 py-3 md:min-w-0 lg:px-4 ' + (index === 0 ? 'bg-surface-container' : 'bg-surface-container-lowest')}>
            <View className="flex-row items-center gap-2">
              <MaterialIcons name={icon} size={17} className="text-icon-default" />
              <Text className="min-w-0 flex-1 font-sans text-label-sm text-on-surface-variant">{label}</Text>
            </View>
            {isPending ? <View className="mb-1 h-6 w-1/2 rounded-ctl bg-surface-container-high" /> : (
              <Text selectable className="break-words font-display text-headline-md text-on-surface lg:text-display-sm">{value ?? '\u2014'}</Text>
            )}
          </View>
        ))}
      </View>
      {errorMessage ? (
        <View className="flex-row flex-wrap items-center justify-between gap-2 rounded-card bg-status-danger-bg px-3 py-2">
          <Text accessibilityRole="alert" className="min-w-0 shrink font-sans text-label-md text-status-danger-fg">{errorMessage}</Text>
          <Button variant="outline" label={t('common.retry')} onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );
}
