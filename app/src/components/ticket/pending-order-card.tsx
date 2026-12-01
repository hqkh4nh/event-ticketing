import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/status-badge';
import { NumericText } from '@/components/ui/numeric-text';
import type { OrderResponse } from '@/lib/api/orders';
import { formatCountdown, formatDateTime, formatVndAmount } from '@/lib/format';

type PendingOrderCardProps = {
  order: OrderResponse;
  remainingMs: number;
  onContinue: () => void;
  onCancel: () => void;
};

export function PendingOrderCard({
  order,
  remainingMs,
  onContinue,
  onCancel,
}: PendingOrderCardProps) {
  const { t, i18n } = useTranslation();

  return (
    <View className="h-64 justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
      <View className="flex-row items-center justify-between gap-3">
        <StatusBadge tone="neutral" icon="schedule" label={t('tickets.pending.status')} />
        <NumericText className="font-semibold text-body-md text-status-warning-fg">
          {formatCountdown(remainingMs)}
        </NumericText>
      </View>

      <View className="min-h-12 justify-center gap-1">
        <Text
          numberOfLines={2}
          className="font-semibold text-body-lg text-on-surface"
        >
          {order.event.title}
        </Text>
        <View className="flex-row items-center gap-2">
          <MaterialIcons name="event" size={17} className="text-icon-default" />
          <Text className="font-sans text-label-md text-on-surface-variant">
            {formatDateTime(order.event.startAt, i18n.language)}
          </Text>
        </View>
      </View>

      <View className="flex-row items-center justify-between gap-3 border-t border-outline-variant pt-3">
        <Text className="font-sans text-label-md text-on-surface-variant">
          {t('tickets.pending.amount')}
        </Text>
        <NumericText className="font-bold text-body-lg text-on-surface">
          {t('event.price', {
            price: formatVndAmount(order.totalVnd, i18n.language),
          })}
        </NumericText>
      </View>

      <View className="flex-row gap-2">
        <Pressable
          accessibilityRole="button"
          className="h-cta-height items-center justify-center rounded-ctl border border-error px-3 active:scale-[0.98] active:bg-status-danger-bg"
          onPress={onCancel}
        >
          <Text className="font-semibold text-body-md text-error">
            {t('order.cancelPending')}
          </Text>
        </Pressable>
        <View className="min-w-0 flex-1">
          <Button
            icon="qr-code-2"
            label={t('tickets.pending.continuePayment')}
            onPress={onContinue}
          />
        </View>
      </View>
    </View>
  );
}
