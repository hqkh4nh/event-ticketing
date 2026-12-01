import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

import { AdminStatusBadge } from '@/components/admin/admin-ui';
import type { AdminEvent } from '@/lib/api/admin';

export function AdminEventCard({
  event,
  statusLabel,
  soldLabel,
  featuredLabel,
  featureLabel,
  unfeatureLabel,
  approveLabel,
  hideLabel,
  unhideLabel,
  openLabel,
  formattedDate,
  onToggleFeatured,
  onApprove,
  onToggleHidden,
  onOpen,
  busy = false,
}: {
  event: AdminEvent;
  statusLabel: string;
  soldLabel: string;
  featuredLabel: string;
  featureLabel: string;
  unfeatureLabel: string;
  approveLabel: string;
  hideLabel: string;
  unhideLabel: string;
  openLabel: string;
  formattedDate: string;
  onToggleFeatured: () => void;
  onApprove: () => void;
  onToggleHidden: () => void;
  onOpen: () => void;
  busy?: boolean;
}) {
  const featureDisabled =
    busy || (!event.featured && event.status !== 'PUBLISHED');

  return (
    <View className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={openLabel}
        onPress={onOpen}
        className="flex-row gap-3 p-4 active:bg-surface-container-low"
      >
        <View className="h-20 w-20 items-center justify-center rounded-lg bg-surface-container">
          <MaterialIcons name="event" size={32} className="text-icon-default" />
        </View>
        <View className="min-w-0 flex-1 gap-1.5">
          <View className="flex-row flex-wrap items-center gap-2">
            <AdminStatusBadge status={event.status} label={statusLabel} />
            {event.featured ? (
              <View className="flex-row items-center gap-1 rounded-full bg-status-info-bg px-2.5 py-1">
                <MaterialIcons name="star" size={13} className="text-status-info-icon" />
                <Text className="font-medium text-label-sm text-status-info-fg">
                  {featuredLabel}
                </Text>
              </View>
            ) : null}
          </View>
          <Text numberOfLines={2} className="font-semibold text-body-md text-on-surface">
            {event.title}
          </Text>
          <Text numberOfLines={1} className="font-sans text-label-sm text-on-surface-variant">
            {event.organizerName}
          </Text>
        </View>
        <MaterialIcons name="chevron-right" size={22} className="self-center text-icon-default" />
      </Pressable>

      <View className="gap-2 border-t border-outline-variant px-4 py-3">
        <View className="flex-row items-center gap-2">
          <MaterialIcons name="schedule" size={17} className="text-on-surface-variant" />
          <Text className="font-sans text-label-sm text-on-surface-variant">
            {formattedDate}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <MaterialIcons name="location-on" size={17} className="text-on-surface-variant" />
          <Text
            numberOfLines={1}
            className="min-w-0 flex-1 font-sans text-label-sm text-on-surface-variant"
          >
            {event.venue}
          </Text>
        </View>
        <View className="flex-row items-center gap-2">
          <MaterialIcons name="confirmation-number" size={17} className="text-icon-default" />
          <Text className="font-medium text-label-sm text-on-surface-variant">
            {soldLabel}
          </Text>
        </View>
        {event.hiddenReason ? (
          <View className="flex-row items-start gap-2">
            <MaterialIcons name="visibility-off" size={17} className="text-status-neutral-icon" />
            <Text
              numberOfLines={2}
              className="min-w-0 flex-1 font-sans text-label-sm text-status-neutral-fg"
            >
              {event.hiddenReason}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="flex-row gap-2 border-t border-outline-variant p-3">
        {event.status === 'PENDING_REVIEW' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={onApprove}
            className="h-touch-target-min flex-1 flex-row items-center justify-center gap-2 rounded-full bg-primary active:opacity-80"
          >
            <MaterialIcons name="verified" size={18} className="text-on-primary" />
            <Text className="font-semibold text-label-sm text-on-primary">
              {approveLabel}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy, disabled: featureDisabled }}
            disabled={featureDisabled}
            onPress={onToggleFeatured}
            className={[
              'h-touch-target-min flex-1 flex-row items-center justify-center gap-2 rounded-full border border-outline active:bg-surface-container',
              featureDisabled ? 'opacity-40' : '',
            ].join(' ')}
          >
            <MaterialIcons
              name={event.featured ? 'star-outline' : 'star'}
              size={18}
              className="text-on-surface"
            />
            <Text className="font-semibold text-label-sm text-on-surface">
              {event.featured ? unfeatureLabel : featureLabel}
            </Text>
          </Pressable>
        )}

        {event.status === 'PUBLISHED' || event.status === 'HIDDEN' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy, disabled: busy }}
            disabled={busy}
            onPress={onToggleHidden}
            className={[
              'h-touch-target-min flex-1 flex-row items-center justify-center gap-2 rounded-full border border-outline active:bg-surface-container',
              busy ? 'opacity-40' : '',
            ].join(' ')}
          >
            <MaterialIcons
              name={event.status === 'HIDDEN' ? 'visibility' : 'visibility-off'}
              size={18}
              className="text-on-surface"
            />
            <Text className="font-semibold text-label-sm text-on-surface">
              {event.status === 'HIDDEN' ? unhideLabel : hideLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
