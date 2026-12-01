import { MaterialIcons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

type Props = {
  label: string;
  /** Category and promotion labels use this component. Lifecycle states use StatusBadge. */
  tone?: 'neutral' | 'primary' | 'promo';
  icon?: keyof typeof MaterialIcons.glyphMap;
};

const SURFACE: Record<NonNullable<Props['tone']>, string> = {
  neutral: 'bg-surface-container',
  primary: 'bg-primary-container',
  promo: 'bg-status-info-bg',
};

const FOREGROUND: Record<NonNullable<Props['tone']>, string> = {
  neutral: 'text-on-surface-variant',
  primary: 'text-on-primary-container',
  promo: 'text-status-info-fg',
};

/** Small category or status label. See DESIGN.md, "Chips". */
export function Chip({ label, tone = 'neutral', icon }: Props) {
  const foreground = FOREGROUND[tone];

  return (
    <View
      className={`flex-row items-center gap-1 self-start rounded-full px-2.5 py-1 ${SURFACE[tone]}`}
    >
      {icon ? <MaterialIcons name={icon} size={12} className={foreground} /> : null}
      <Text className={`font-medium text-label-sm ${foreground}`}>{label}</Text>
    </View>
  );
}
