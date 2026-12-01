import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import type { DailySalesStatistic } from '@/lib/api/statistics';
import { formatVndAmount } from '@/lib/format';

const METRICS = ['revenue', 'tickets'] as const;
const AXIS = [1, 0.5, 0];

export function AdminSalesPanel({ daily, onExport }: {
  daily: DailySalesStatistic[];
  onExport: () => void;
}) {
  const { t, i18n } = useTranslation();
  const [metric, setMetric] = useState<(typeof METRICS)[number]>('revenue');
  const isRevenue = metric === 'revenue';
  const values = daily.map((day) => isRevenue ? day.revenueVnd : day.ticketsSold);
  const total = values.reduce((sum, value) => sum + value, 0);
  const max = Math.max(...values, 1);
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const step = Math.max(1, magnitude / 2);
  const ceiling = Math.ceil(max / (2 * step)) * 2 * step;
  const compactNumber = new Intl.NumberFormat(i18n.language, { notation: 'compact', maximumFractionDigits: 1 });
  const dateFormat = new Intl.DateTimeFormat(i18n.language, {
    day: 'numeric', month: 'short', timeZone: 'Asia/Ho_Chi_Minh',
  });
  const formatted = formatVndAmount(total, i18n.language);
  const totalLabel = isRevenue ? t('event.price', { price: formatted }) : formatted;
  const axisDates = [...new Set([0, Math.floor((daily.length - 1) / 2), daily.length - 1])]
    .map((index) => daily[index]).filter(Boolean);

  return (
    <View className="gap-4 rounded-card border border-outline-variant bg-surface-container-lowest px-4 py-4">
      <View className="gap-1">
        <Text accessibilityRole="header" className="font-display text-headline-md text-on-surface">{t('statistics.trendTitle')}</Text>
        <Text className="font-sans text-label-sm text-on-surface-variant">{t('statistics.last30Days')}</Text>
      </View>
      <View className="flex-row flex-wrap items-end justify-between gap-2">
        <View className="min-w-0 shrink gap-0.5">
          <Text className="font-sans text-label-sm text-on-surface-variant">{t('statistics.periodTotal')}</Text>
          <Text accessibilityLiveRegion="polite" className="break-words font-display text-display-sm text-on-surface">{totalLabel}</Text>
        </View>
        <View className="flex-row rounded-ctl bg-surface-container p-1">
          {METRICS.map((option) => (
            <Pressable key={option} accessibilityRole="button" aria-pressed={metric === option}
              onPress={() => setMetric(option)}
              className={'min-h-11 justify-center rounded-ctl px-3 ' + (metric === option ? 'bg-surface-container-lowest' : 'hover:bg-surface-container-high active:opacity-75')}>
              <Text className={'font-semibold text-label-sm ' + (metric === option ? 'text-primary' : 'text-on-surface-variant')}>
                {t('statistics.' + option)}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={t('statistics.' + metric) + ', ' + totalLabel}>
        <View className="flex-row gap-2">
          <View className="w-12 justify-between">
            {AXIS.map((point) => (
              <Text key={point} className="text-right font-sans text-xs text-on-surface-variant">
                {compactNumber.format(ceiling * point)}{isRevenue && point !== 0 ? '\u20ab' : ''}
              </Text>
            ))}
          </View>
          <View className="h-36 min-w-0 flex-1 lg:h-44">
            <View className="absolute inset-x-0 bottom-2 top-2 justify-between">
              {AXIS.map((point) => <View key={point} className="border-t border-chart-grid" />)}
            </View>
            <View className="absolute inset-x-0 bottom-2 top-2 flex-row items-end justify-around gap-1">
              {values.map((value, index) => (
                <View
                  key={daily[index].date}
                  className={'max-w-9 flex-1 rounded-t-sm ' + (isRevenue ? 'bg-chart-revenue' : 'bg-chart-tickets')}
                  style={{ height: `${(value / ceiling) * 100}%` }}
                />
              ))}
            </View>
          </View>
        </View>
        <View className="ml-14 flex-row justify-between gap-2">
          {axisDates.map((day) => (
            <Text key={day.date} className="font-sans text-xs text-on-surface-variant">
              {dateFormat.format(new Date(day.date + 'T00:00:00+07:00'))}
            </Text>
          ))}
        </View>
      </View>
      <View className="items-end border-t border-outline-variant pt-2">
        <Button variant="ghost" icon="file-download" label={t('statistics.export.action')} onPress={onExport} />
      </View>
    </View>
  );
}
