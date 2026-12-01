import { MaterialIcons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

export const statusStyles = {
  success: { background: 'bg-status-success-bg', border: 'border-status-success-border', text: 'text-status-success-fg', icon: 'text-status-success-icon' },
  warning: { background: 'bg-status-warning-bg', border: 'border-status-warning-border', text: 'text-status-warning-fg', icon: 'text-status-warning-icon' },
  danger: { background: 'bg-status-danger-bg', border: 'border-status-danger-border', text: 'text-status-danger-fg', icon: 'text-status-danger-icon' },
  info: { background: 'bg-status-info-bg', border: 'border-status-info-border', text: 'text-status-info-fg', icon: 'text-status-info-icon' },
  neutral: { background: 'bg-status-neutral-bg', border: 'border-status-neutral-border', text: 'text-status-neutral-fg', icon: 'text-status-neutral-icon' },
} as const;

export type StatusTone = keyof typeof statusStyles;
export type StatusAppearance = { tone: StatusTone; icon: keyof typeof MaterialIcons.glyphMap };

export const eventStatusAppearance = {
  DRAFT: { tone: 'neutral', icon: 'edit-note' },
  PENDING_REVIEW: { tone: 'neutral', icon: 'schedule' },
  PUBLISHED: { tone: 'success', icon: 'public' },
  CANCELLED: { tone: 'neutral', icon: 'event-busy' },
  HIDDEN: { tone: 'neutral', icon: 'visibility-off' },
} satisfies Record<string, StatusAppearance>;

export function StatusBadge({ label, tone, icon, quiet = false }: StatusAppearance & {
  label: string;
  quiet?: boolean;
}) {
  const style = statusStyles[tone];

  return (
    <View className={['flex-row items-center gap-1.5 self-start', quiet ? '' : 'rounded-ctl border px-2.5 py-1 ' + style.background + ' ' + style.border].join(' ')}>
      <MaterialIcons accessible={false} aria-hidden name={icon} size={16} className={style.icon} />
      <Text className={'shrink font-medium text-label-sm ' + style.text}>{label}</Text>
    </View>
  );
}
