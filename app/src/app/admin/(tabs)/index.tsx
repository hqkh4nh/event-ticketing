import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AdminScreenHeader,
  AdminStatusBadge,
} from '@/components/admin/admin-ui';
import {
  AdminActionQueues,
  AdminKpiStrip,
} from '@/components/admin/admin-operations-dashboard';
import { AdminSalesPanel } from '@/components/admin/admin-sales-panel';
import { TopEventsSection } from '@/components/statistics/sales-statistics-dashboard';
import { formatVndAmount } from '@/lib/format';
import { RevenueReportDialog } from '@/components/statistics/revenue-report-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { DESKTOP_BREAKPOINT } from '@/constants/breakpoints';
import {
  adminKeys,
  listAdminEvents,
  listAdminOrganizers,
} from '@/lib/api/admin';
import { toUserMessage } from '@/lib/api/error-message';
import {
  listPaymentReviews,
  paymentReviewKeys,
} from '@/lib/api/payment-reviews';
import { getAdminStatistics, statisticsKeys } from '@/lib/api/statistics';
import { listAdminWithdrawals, withdrawalKeys } from '@/lib/api/withdrawals';

const PENDING_ORGANIZERS_QUERY = {
  status: 'PENDING',
  page: 1,
  limit: 3,
} as const;
const PENDING_WITHDRAWALS_QUERY = { status: 'PENDING', page: 1, limit: 1 } as const;
const PENDING_EVENTS_QUERY = {
  status: 'PENDING_REVIEW',
  page: 1,
  limit: 1,
} as const;
const OPEN_PAYMENT_REVIEWS_QUERY = {
  resolved: false,
  page: 1,
  limit: 1,
} as const;

export default function AdminOverviewScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const split = width >= DESKTOP_BREAKPOINT;
  const [reportOpen, setReportOpen] = useState(false);

  const pendingQuery = useQuery({
    queryKey: adminKeys.organizerList(PENDING_ORGANIZERS_QUERY),
    queryFn: () => listAdminOrganizers(PENDING_ORGANIZERS_QUERY),
  });
  const pendingEventsQuery = useQuery({
    queryKey: adminKeys.eventList(PENDING_EVENTS_QUERY),
    queryFn: () => listAdminEvents(PENDING_EVENTS_QUERY),
  });
  const paymentReviewQuery = useQuery({
    queryKey: paymentReviewKeys.list(OPEN_PAYMENT_REVIEWS_QUERY),
    queryFn: () => listPaymentReviews(OPEN_PAYMENT_REVIEWS_QUERY),
  });
  const withdrawalQuery = useQuery({
    queryKey: withdrawalKeys.adminList(PENDING_WITHDRAWALS_QUERY),
    queryFn: () => listAdminWithdrawals(PENDING_WITHDRAWALS_QUERY),
  });
  const statisticsQuery = useQuery({
    queryKey: statisticsKeys.admin(),
    queryFn: getAdminStatistics,
  });

  const pendingAccounts = pendingQuery.data?.items ?? [];

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <View className="w-full max-w-wide flex-1 self-center">
        <AdminScreenHeader
          title={t('admin.tabs.overview')}
          description={new Intl.DateTimeFormat(i18n.language, {
            dateStyle: 'full',
          }).format(new Date())}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerClassName="gap-6 px-container-padding py-5 lg:gap-7"
        >
          <AdminKpiStrip
            statistics={statisticsQuery.data}
            isPending={statisticsQuery.isPending}
            errorMessage={statisticsQuery.isError ? toUserMessage(statisticsQuery.error, t) : undefined}
            onRetry={() => void statisticsQuery.refetch()}
          />
          <View className={split ? 'flex-row items-start gap-5' : 'gap-6'}>
            <View className={split ? 'min-w-0 flex-[0.8]' : ''}>
              <AdminActionQueues
                withdrawalQueue={
                  withdrawalQuery.isPending
                    ? { status: 'pending' }
                    : withdrawalQuery.isError
                      ? { status: 'error', onRetry: () => void withdrawalQuery.refetch() }
                      : { status: 'success', count: withdrawalQuery.data.total }
                }
                onOpenWithdrawals={() => router.push('/admin/withdrawals')}
                organizerQueue={
                  pendingQuery.isPending
                    ? { status: 'pending' }
                    : pendingQuery.isError
                      ? {
                          status: 'error',
                          onRetry: () => void pendingQuery.refetch(),
                        }
                      : { status: 'success', count: pendingQuery.data.total }
                }
                eventQueue={
                  pendingEventsQuery.isPending
                    ? { status: 'pending' }
                    : pendingEventsQuery.isError
                      ? {
                          status: 'error',
                          onRetry: () => void pendingEventsQuery.refetch(),
                        }
                      : {
                          status: 'success',
                          count: pendingEventsQuery.data.total,
                        }
                }
                paymentQueue={
                  paymentReviewQuery.isPending
                    ? { status: 'pending' }
                    : paymentReviewQuery.isError
                      ? {
                          status: 'error',
                          onRetry: () => void paymentReviewQuery.refetch(),
                        }
                      : {
                          status: 'success',
                          count: paymentReviewQuery.data.openCount,
                        }
                }
                onOpenOrganizers={() => router.push('/admin/accounts')}
                onOpenEvents={() => router.push('/admin/events')}
                onOpenPayments={() => router.push('/admin/payments/review')}
                organizerPreview={pendingAccounts.length ? (
                  <View className="border-t border-outline-variant">
                    <Text accessibilityRole="header" className="px-4 pt-3 font-semibold text-label-md text-on-surface-variant">
                      {t('admin.overview.pendingPreview')}
                    </Text>
                    {pendingAccounts.map((account, index) => (
                      <Pressable
                        key={account.id}
                        accessibilityRole="button"
                        onPress={() => router.push('/admin/accounts')}
                        className={[
                          'min-h-touch-target-min flex-row items-center gap-3 p-4 hover:bg-surface-container-low active:bg-surface-container',
                          index === 0 ? '' : 'border-t border-outline-variant',
                        ].join(' ')}
                      >
                        <View className="h-10 w-10 items-center justify-center rounded-ctl bg-surface-container">
                          <MaterialIcons
                            name="person"
                            size={20}
                            className="text-on-surface-variant"
                          />
                        </View>
                        <View className="min-w-0 flex-1 gap-0.5">
                          <Text
                            numberOfLines={1}
                            className="font-medium text-body-md text-on-surface"
                          >
                            {account.fullName}
                          </Text>
                          <Text
                            numberOfLines={1}
                            className="font-sans text-label-sm text-on-surface-variant"
                          >
                            {account.email ?? t('admin.accounts.emailUnavailable')}
                          </Text>
                        </View>
                        <AdminStatusBadge
                          status="PENDING"
                          label={t('admin.status.PENDING')}
                        />
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              />
            </View>
            {statisticsQuery.data ? (
              <View className={split ? 'min-w-0 flex-[1.2]' : ''}>
                {statisticsQuery.data.summary.paidOrders > 0 ? (
                  <AdminSalesPanel daily={statisticsQuery.data.daily} onExport={() => setReportOpen(true)} />
                ) : (
                  <View className="rounded-card border border-outline-variant bg-surface-container-lowest">
                    <EmptyState icon="query-stats" title={t('statistics.noSalesTitle')} description={t('statistics.noSalesDescription')} />
                  </View>
                )}
              </View>
            ) : null}
          </View>
          {statisticsQuery.data && statisticsQuery.data.summary.paidOrders > 0 ? (
            <TopEventsSection
              events={statisticsQuery.data.topEvents}
              currency={(value) => t('event.price', { price: formatVndAmount(value, i18n.language) })}
            />
          ) : null}
        </ScrollView>
      </View>
      <RevenueReportDialog
        scope="admin"
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
      />
    </SafeAreaView>
  );
}
