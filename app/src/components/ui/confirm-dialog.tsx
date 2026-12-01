import { MaterialIcons } from '@expo/vector-icons';
import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';

import { themes } from '@/design/themes';
import { useColorScheme } from '@/hooks/use-color-scheme';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  icon?: keyof typeof MaterialIcons.glyphMap;
  loading?: boolean;
  tone?: 'error' | 'primary';
};

export function ConfirmDialog({
  visible,
  title,
  description,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  icon = 'warning-amber',
  loading = false,
  tone = 'error',
}: ConfirmDialogProps) {
  const colorScheme = useColorScheme() ?? 'light';
  const isPrimary = tone === 'primary';

  return (
    <Modal
      aria-label={title}
      animationType="fade"
      onRequestClose={() => {
        if (!loading) onCancel();
      }}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View className="flex-1 items-center justify-center px-container-padding">
        <Pressable
          aria-hidden
          accessible={false}
          tabIndex={-1}
          className="absolute inset-0 bg-media-overlay/60"
          disabled={loading}
          onPress={loading ? undefined : onCancel}
        />

        <View
          accessibilityViewIsModal
          className="w-full items-center gap-4 rounded-xl border border-outline-variant bg-surface-container-lowest p-6"
          style={[themes[colorScheme], { maxWidth: 420 }]}
        >
          <View
            className={[
              'h-14 w-14 items-center justify-center rounded-full',
              isPrimary ? 'bg-primary-container' : 'bg-status-danger-bg',
            ].join(' ')}
          >
            <MaterialIcons
              name={icon}
              size={28}
              className={
                isPrimary ? 'text-on-primary-container' : 'text-status-danger-fg'
              }
            />
          </View>

          <View className="items-center gap-2">
            <Text className="text-center font-semibold text-headline-md text-on-surface">
              {title}
            </Text>
            <Text className="text-center font-sans text-body-md text-on-surface-variant">
              {description}
            </Text>
          </View>

          <View className="mt-2 w-full flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: loading }}
              className={[
                'h-cta-height flex-1 items-center justify-center rounded-ctl border border-outline active:scale-[0.98] active:opacity-80',
                loading ? 'opacity-40' : '',
              ].join(' ')}
              disabled={loading}
              onPress={onCancel}
            >
              <Text className="font-semibold text-body-md text-on-surface">{cancelLabel}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ busy: loading, disabled: loading }}
              className={[
                'h-cta-height flex-1 items-center justify-center rounded-ctl active:scale-[0.98] active:opacity-80',
                isPrimary ? 'bg-primary' : 'bg-error',
                loading ? 'opacity-40' : '',
              ].join(' ')}
              disabled={loading}
              onPress={onConfirm}
            >
              {loading ? (
                <ActivityIndicator
                  className={isPrimary ? 'text-on-primary' : 'text-on-error'}
                />
              ) : (
                <Text
                  className={[
                    'font-semibold text-body-md',
                    isPrimary ? 'text-on-primary' : 'text-on-error',
                  ].join(' ')}
                >
                  {confirmLabel}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
