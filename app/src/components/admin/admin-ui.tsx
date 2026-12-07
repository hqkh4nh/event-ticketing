import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, Text, View, type ViewProps } from 'react-native';

import { NotificationBell } from '@/components/notifications/notification-bell';
import { eventStatusAppearance, StatusBadge, type StatusAppearance } from '@/components/ui/status-badge';

type IconName = keyof typeof MaterialIcons.glyphMap;

export function AdminScreenHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <View className="gap-3 border-b border-outline-variant px-container-padding py-5">
      <View className="flex-row items-center justify-between gap-4">
        <View className="min-w-0 flex-1 gap-1">
          <Text accessibilityRole="header" className="font-display text-display-sm text-on-surface lg:text-display-lg">{title}</Text>
          {description ? (
            <Text className="font-sans text-label-md text-on-surface-variant">
              {description}
            </Text>
          ) : null}
        </View>
        <View className="flex-row items-center gap-3">
          {action}
          <NotificationBell />
        </View>
      </View>
    </View>
  );
}

const METRIC_TONES = {
  primary: {
    iconSurface: 'bg-primary-container',
    icon: 'text-on-primary-container',
  },
  success: {
    iconSurface: 'bg-status-success-bg',
    icon: 'text-status-success-fg',
  },
  warning: {
    iconSurface: 'bg-status-warning-bg',
    icon: 'text-status-warning-fg',
  },
  error: {
    iconSurface: 'bg-status-danger-bg',
    icon: 'text-status-danger-fg',
  },
} as const;

export function AdminMetricCard({
  icon,
  label,
  value,
  helper,
  tone = 'primary',
  style,
}: {
  icon: IconName;
  label: string;
  value: string;
  helper: string;
  tone?: keyof typeof METRIC_TONES;
  style?: ViewProps['style'];
}) {
  const colors = METRIC_TONES[tone];

  return (
    <View
      className="min-h-40 justify-between gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-4"
      style={style}
    >
      <View className={`h-11 w-11 items-center justify-center rounded-lg ${colors.iconSurface}`}>
        <MaterialIcons name={icon} size={23} className={colors.icon} />
      </View>
      <View className="gap-1">
        <Text className="font-bold text-numeric-lg text-on-surface">{value}</Text>
        <Text className="font-medium text-label-md text-on-surface">{label}</Text>
        <Text className="font-sans text-label-sm text-on-surface-variant">{helper}</Text>
      </View>
    </View>
  );
}

const STATUS_TONES = {
  PENDING: { tone: 'neutral', icon: 'schedule' },
  ACTIVE: { tone: 'success', icon: 'check-circle' },
  BLOCKED: { tone: 'danger', icon: 'block' },
  ...eventStatusAppearance,
} satisfies Record<string, StatusAppearance>;

export function AdminStatusBadge({ status, label }: { status: keyof typeof STATUS_TONES; label: string }) {
  return <StatusBadge {...STATUS_TONES[status]} label={label} />;
}

export function AdminSectionHeader({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View className="flex-row items-end justify-between gap-3">
      <View className="min-w-0 flex-1 gap-0.5">
        <Text className="font-semibold text-headline-md text-on-surface">{title}</Text>
        {description ? (
          <Text className="font-sans text-label-sm text-on-surface-variant">
            {description}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          className="min-h-touch-target-min justify-center rounded-ctl px-3 active:bg-primary/10"
        >
          <Text className="font-semibold text-label-md text-primary">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function AdminIconButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      className="h-touch-target-min w-touch-target-min items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest active:bg-surface-container"
    >
      <MaterialIcons name={icon} size={22} className="text-on-surface" />
    </Pressable>
  );
}
