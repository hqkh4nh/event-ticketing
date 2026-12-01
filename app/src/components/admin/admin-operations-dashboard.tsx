import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Pressable,
  Text,
  useWindowDimensions,
  View,
  type ViewProps,
} from 'react-native';

import {
  SalesTrendChart,
  TopEventsSection,
} from '@/components/statistics/sales-statistics-dashboard';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { formatVndAmount } from '@/lib/format';
import type { SalesStatistics } from '@/lib/api/statistics';

type IconName = keyof typeof MaterialIcons.glyphMap;
export type AdminQueueState =
  | { status: 'pending' }
  | { status: 'error'; onRetry: () => void }
  | { status: 'success'; count: number };

export function AdminActionQueues({
  organizerQueue,
  eventQueue,
  paymentQueue,
  withdrawalQueue,
  onOpenOrganizers,
  onOpenEvents,
  onOpenPayments,
  onOpenWithdrawals,
}: {
  organizerQueue: AdminQueueState;
  eventQueue: AdminQueueState;
  paymentQueue: AdminQueueState;
  withdrawalQueue: AdminQueueState;
  onOpenOrganizers: () => void;
  onOpenEvents: () => void;
  onOpenPayments: () => void;
  onOpenWithdrawals: () => void;
}) {
  const { t } = useTranslation();

  return (
    <View className="gap-3">
      <SectionHeading
        title={t('admin.overview.needsActionTitle')}
        description={t('admin.overview.needsActionDescription')}
      />
        <View nativeID="admin-action-queues" className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container-lowest">
        <QueueCard
          icon="person-add-alt-1"
          title={t('admin.overview.pendingOrganizerQueueTitle')}
          description={t('admin.overview.pendingOrganizerQueueDescription')}
          state={organizerQueue}
          onOpen={onOpenOrganizers}
        />
        <QueueCard
          icon="pending-actions"
          title={t('admin.overview.pendingEventQueueTitle')}
          description={t('admin.overview.pendingEventQueueDescription')}
          state={eventQueue}
          onOpen={onOpenEvents}
        />
<QueueCard
          icon="account-balance"
          title={t('admin.overview.paymentReviewQueueTitle')}
          description={t('admin.overview.paymentReviewQueueDescription')}
          state={paymentQueue}
          onOpen={onOpenPayments}
        />
        <QueueCard
          icon="account-balance-wallet"
          title={t('admin.tabs.withdrawals')}
          description={t('admin.overview.withdrawalQueueDescription')}
          state={withdrawalQueue}
          onOpen={onOpenWithdrawals}
            last
        />
      </View>
    </View>
  );
}

export function AdminPlatformOverview({
  statistics,
  isPending,
  errorMessage,
  onRetry,
  onExportReport,
}: {
  statistics?: SalesStatistics;
  isPending: boolean;
  errorMessage?: string;
  onRetry: () => void;
  onExportReport: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { width } = useWindowDimensions();
  const snapshotWidth = width >= 760 ? '23.5%' : '48.5%';
  const number = (value: number) => formatVndAmount(value, i18n.language);
  const currency = (value: number) =>
    t('event.price', { price: formatVndAmount(value, i18n.language) });

  return (
    <View className="gap-3">
      <SectionHeading
        title={t('admin.overview.platformTitle')}
        description={t('admin.overview.platformDescription')}
      />

      {isPending ? (
        <View className="items-center rounded-xl border border-outline-variant bg-surface-container-lowest py-16">
          <ActivityIndicator className="text-primary" />
        </View>
      ) : errorMessage ? (
        <View className="rounded-xl border border-outline-variant bg-surface-container-lowest">
          <EmptyState
            icon="query-stats"
            title={t('statistics.loadErrorTitle')}
            description={errorMessage}
            action={
              <Button
                icon="refresh"
                label={t('common.retry')}
                onPress={onRetry}
              />
            }
          />
        </View>
      ) : statistics ? (
        <View className="gap-8">
          <View className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
            <View className="flex-row items-center gap-3 border-b border-outline-variant bg-secondary-container px-4 py-3">
              <View className="h-10 w-10 items-center justify-center rounded-ctl bg-secondary">
                <MaterialIcons
                  name="analytics"
                  size={21}
                  className="text-on-secondary"
                />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="font-semibold text-body-md text-on-secondary-container">
                  {t('admin.overview.platformPulse')}
                </Text>
                <Text className="font-sans text-label-sm text-on-secondary-container">
                  {t('admin.overview.platformPulseDescription')}
                </Text>
              </View>
            </View>
            <View className="flex-row flex-wrap justify-between gap-y-2 p-3">
              <SnapshotMetric
                icon="account-balance-wallet"
                label={t('statistics.metrics.revenue')}
                value={currency(statistics.summary.paidRevenueVnd)}
                style={{ width: width < 760 ? '100%' : snapshotWidth }}
              />
              <SnapshotMetric
                icon="confirmation-number"
                label={t('admin.overview.ticketsIssued')}
                value={number(statistics.summary.ticketsSold)}
                style={{ width: snapshotWidth }}
              />
              <SnapshotMetric
                icon="receipt-long"
                label={t('statistics.metrics.orders')}
                value={number(statistics.summary.paidOrders)}
                style={{ width: snapshotWidth }}
              />
              <SnapshotMetric
                icon="event-available"
                label={t('statistics.metrics.events')}
                value={number(statistics.summary.publishedEvents)}
                style={{ width: snapshotWidth }}
              />
            </View>
          </View>

          {statistics.summary.paidOrders > 0 ? (
            <>
              <SalesTrendChart
                daily={statistics.daily}
                onExportReport={onExportReport}
              />
              <TopEventsSection
                events={statistics.topEvents}
                currency={currency}
              />
            </>
          ) : (
            <View className="rounded-xl border border-outline-variant bg-surface-container-lowest">
              <EmptyState
                icon="query-stats"
                title={t('statistics.noSalesTitle')}
                description={t('statistics.noSalesDescription')}
              />
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

function QueueCard({
  icon,
  title,
  description,
  state,
  onOpen,
  last,
}: {
  icon: IconName;
  title: string;
  description: string;
  state: AdminQueueState;
  onOpen: () => void;
  last?: boolean;
}) {
  const { t } = useTranslation();
  const count = state.status === 'success' ? state.count : undefined;
  const text = state.status === 'error'
    ? 'text-error'
    : count
      ? 'text-warning'
      : 'text-on-surface-variant';
  const statusDescription =
    state.status === 'pending'
      ? t('admin.overview.queueLoading')
      : state.status === 'error'
        ? t('admin.overview.queueLoadError')
        : state.count === 0
          ? t('admin.overview.queueClear')
          : description;
  const accessibilityStatus = count ? String(count) : statusDescription;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}: ${accessibilityStatus}`}
      accessibilityState={{ busy: state.status === 'pending' }}
      onPress={state.status === 'error' ? state.onRetry : onOpen}
      className={`min-h-14 flex-row items-center gap-3 px-4 py-3 hover:bg-surface-container active:bg-surface-container-high ${last ? '' : 'border-b border-outline-variant'}`}
    >
      <MaterialIcons name={state.status === 'error' ? 'cloud-off' : icon} size={23} className={text} />
      <View className="min-w-0 flex-1 gap-1">
        <Text className="font-semibold text-body-md text-on-surface">{title}</Text>
        {state.status !== 'pending' && count !== 0 ? (
          <Text className="font-sans text-label-md text-on-surface-variant">{statusDescription}</Text>
        ) : null}
      </View>
      {state.status === 'pending' ? (
        <ActivityIndicator className={text} />
      ) : count !== undefined ? (
        <Text className={`font-bold text-headline-md ${text}`}>{count}</Text>
      ) : null}
      <MaterialIcons name={state.status === 'error' ? 'refresh' : 'chevron-right'} size={20} className={text} />
    </Pressable>
  );
}

function SnapshotMetric({
  icon,
  label,
  value,
  style,
}: {
  icon: IconName;
  label: string;
  value: string;
  style?: ViewProps['style'];
}) {
  return (
    <View
      className="min-h-24 gap-2 border-b border-outline-variant p-3"
      style={style}
    >
      <MaterialIcons name={icon} size={18} className="text-on-surface-variant" />
      <View className="gap-0.5">
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          className="font-bold text-headline-md text-on-surface"
        >
          {value}
        </Text>
        <Text className="font-sans text-label-sm text-on-surface-variant">
          {label}
        </Text>
      </View>
    </View>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <View className="gap-0.5">
      <Text className="font-semibold text-headline-md text-on-surface">
        {title}
      </Text>
      <Text className="font-sans text-label-sm text-on-surface-variant">
        {description}
      </Text>
    </View>
  );
}
