import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { NumericText } from '@/components/ui/numeric-text';
import type { EventSummary } from '@/lib/api/events';
import { formatDayMonth, formatVndAmount } from '@/lib/format';

export function FeaturedEventCard({
  event,
  fullWidth = false,
  posterHeight,
  posterRatio,
  layout = 'shelf',
}: {
  event: EventSummary;
  fullWidth?: boolean;
  posterHeight?: number;
  posterRatio?: number;
  layout?: 'shelf' | 'lead' | 'lead-wide' | 'support' | 'poster';
}) {
  const { t, i18n } = useTranslation();
  const [failedImage, setFailedImage] = useState<string>();
  const hasPoster = event.coverImageUrl && event.coverImageUrl !== failedImage;
  const price = event.minPriceVnd === 0
    ? t('event.free')
    : t('event.priceFrom', { price: formatVndAmount(event.minPriceVnd, i18n.language) });

  if (layout !== 'shelf') {
    const lead = layout === 'lead' || layout === 'lead-wide';
    const split = layout === 'lead-wide' || layout === 'support';
    const support = layout === 'support';
    return (
      <Link href={{ pathname: '/event/[id]', params: { id: event.id } }} asChild>
        <Pressable className={`flex-1 overflow-hidden rounded-card border border-outline-variant bg-surface-container-lowest active:bg-surface-container ${split ? 'flex-row' : ''}`}>
          <View
            className={`overflow-hidden bg-secondary-container ${layout === 'lead-wide' ? 'w-[54%]' : support ? 'w-[34%]' : 'w-full'}`}
            style={layout === 'lead-wide' ? { minHeight: 340 } : support ? { minHeight: 128 } : { aspectRatio: posterRatio ?? (lead ? 2 : 4 / 3) }}
          >
            {hasPoster ? <Image source={event.coverImageUrl} contentFit="cover" style={{ flex: 1 }} onError={() => setFailedImage(event.coverImageUrl ?? undefined)} /> : (
              <View className="flex-1 items-center justify-center">
                <MaterialIcons name="event-note" size={support ? 26 : 42} className="text-on-secondary-container" />
              </View>
            )}
          </View>
          <View className={`min-w-0 flex-1 gap-1.5 ${layout === 'lead-wide' ? 'justify-center p-5 xl:p-7' : lead ? 'p-4' : 'p-3'}`}>
            <Text className="font-medium text-xs text-secondary">
              {formatDayMonth(event.startAt, i18n.language)} {' · '} {t(`event.category.${event.category}`)}
            </Text>
            <Text className={`text-on-surface ${layout === 'lead-wide' ? 'font-display text-display-lg web:text-balance xl:text-[46px] xl:leading-[48px]' : lead ? 'font-display text-display-sm' : support ? 'font-semibold text-label-md' : 'font-display text-body-lg'}`}>
              {event.title}
            </Text>
            <Text className="font-sans text-xs text-on-surface-variant">{event.city}</Text>
            <View className={`flex-row items-center gap-2 self-start ${lead ? 'mt-3 rounded-ctl bg-primary px-3 py-2' : 'mt-auto pt-1'}`}>
              <NumericText className={`shrink font-semibold text-label-sm ${lead ? 'text-on-primary' : 'text-on-surface'}`}>{price}</NumericText>
              <MaterialIcons name="arrow-forward" size={lead ? 18 : 15} className={lead ? 'text-on-primary' : 'text-primary'} />
            </View>
          </View>
        </Pressable>
      </Link>
    );
  }

  return (
    <Link href={{ pathname: '/event/[id]', params: { id: event.id } }} asChild>
      <Pressable className={fullWidth ? 'w-full active:opacity-80' : 'w-[280px] active:opacity-80'}>
        <View
          className="overflow-hidden rounded-lg bg-secondary-container"
          style={{ height: hasPoster ? Math.min(posterHeight ?? 160, 192) : 92 }}
        >
          {hasPoster ? (
            <Image source={event.coverImageUrl} contentFit="cover" style={{ flex: 1 }}
              onError={() => setFailedImage(event.coverImageUrl ?? undefined)}
            />
          ) : (
            <View className="flex-1 flex-row items-end justify-between p-4">
              <Text className="font-display text-display-sm text-on-secondary-container">
                {formatDayMonth(event.startAt, i18n.language)}
              </Text>
              <MaterialIcons name="event-note" size={30} className="text-on-secondary-container" />
            </View>
          )}
        </View>
        <View className="gap-1 border-b border-outline-variant py-3">
          <Text className="font-semibold text-body-lg text-on-surface">{event.title}</Text>
          <Text className="font-sans text-label-md text-on-surface-variant">
            {formatDayMonth(event.startAt, i18n.language)} {' · '} {event.city}
          </Text>
          <NumericText className="font-semibold text-label-md text-on-surface">{price}</NumericText>
        </View>
      </Pressable>
    </Link>
  );
}
