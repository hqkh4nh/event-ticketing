import { MaterialIcons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, type PressableProps, Text } from 'react-native';

type Props = Omit<PressableProps, 'children'> & {
  icon?: keyof typeof MaterialIcons.glyphMap;
  label: string;
  loading?: boolean;
  // `outline` is the secondary (thin-bordered) button; `ghost` is text only.
  variant?: 'primary' | 'outline' | 'ghost';
};

const CONTAINER: Record<NonNullable<Props['variant']>, string> = {
  primary: 'bg-primary',
  outline: 'border border-outline bg-surface-container-lowest',
  ghost: '',
};

export function Button({
  icon,
  label,
  loading = false,
  variant = 'primary',
  disabled,
  className,
  accessibilityState,
  ...props
}: Props) {
  const isDisabled = disabled === true || loading;
  const unavailable = isDisabled && !loading;
  const textTone = unavailable ? 'text-control-disabled-fg'
    : variant === 'primary' ? 'text-on-primary' : variant === 'outline' ? 'text-on-surface' : 'text-on-surface-variant';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ ...accessibilityState, disabled: isDisabled, busy: loading }}
      aria-busy={loading || undefined}
      disabled={isDisabled}
      className={[
        'min-h-cta-height flex-row items-center justify-center gap-2 rounded-ctl px-4 py-2',
        unavailable ? 'bg-control-disabled-bg' : CONTAINER[variant],
        isDisabled ? '' : variant === 'primary'
          ? 'hover:bg-control-primary-hover active:bg-control-primary-pressed'
          : 'hover:bg-control-hover active:bg-control-pressed',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {loading ? <ActivityIndicator className={textTone} /> : icon ? (
        <MaterialIcons name={icon} size={20} className={textTone} />
      ) : null}
      <Text className={`shrink text-center font-semibold text-body-md ${textTone}`}>{label}</Text>
    </Pressable>
  );
}
