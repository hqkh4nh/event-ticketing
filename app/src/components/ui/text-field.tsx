import { forwardRef, useId } from 'react';
import { Platform, Text, TextInput, type TextInputInstance, type TextInputProps, View } from 'react-native';

import { useTokens } from '@/hooks/use-tokens';

type Props = TextInputProps & {
  label: string;
  error?: string;
  helper?: string;
};

/** Label above, error below. See DESIGN.md, "Input Fields". */
export const TextField = forwardRef<TextInputInstance, Props>(function TextField(
  { label, error, helper, className, ...props },
  ref,
) {
  const hasError = Boolean(error);
  const messageId = useId();
  const tokens = useTokens();
  const webSemantics = Platform.OS === 'web' ? {
    'aria-invalid': hasError || undefined,
    'aria-describedby': error || helper ? messageId : undefined,
  } : {};

  return (
    <View className="gap-2">
      <Text className="font-medium text-label-md text-on-surface-variant">{label}</Text>

      <TextInput
        ref={ref}
        className={[
          'min-h-touch-target-min rounded-ctl border px-4 py-3',
          props.multiline ? 'min-h-28' : '',
          'font-sans text-body-md',
          'bg-surface-container-lowest text-on-surface',
          hasError ? 'border-error' : 'border-outline',
          !hasError && Platform.OS !== 'web' ? 'focus:border-control-focus' : '',
          props.editable === false ? 'bg-surface-container-low text-on-surface-variant' : '',
          className,
        ].join(' ')}
        placeholderTextColor={tokens['on-surface-variant']}
        accessibilityLabel={label}
        textAlignVertical={props.multiline ? "top" : "center"}
        {...props}
        {...webSemantics}
      />

      {hasError ? (
        <Text nativeID={messageId} accessibilityLiveRegion="polite" className="font-sans text-label-md text-error">{error}</Text>
      ) : helper ? (
        <Text nativeID={messageId} className="font-sans text-label-sm text-on-surface-variant">{helper}</Text>
      ) : null}
    </View>
  );
});
