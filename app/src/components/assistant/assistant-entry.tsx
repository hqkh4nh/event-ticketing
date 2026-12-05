import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import { useAuthStore } from '@/stores/auth-store';

export function AssistantEntry({
  eventId,
  orderId,
  contextTitle,
}: {
  eventId?: string;
  orderId?: string;
  contextTitle?: string;
}) {
  const router = useRouter();
  const { t } = useTranslation();
  const isAttendee = useAuthStore(
    (state) => Boolean(state.token) && state.user?.role === 'ATTENDEE',
  );
  if (!isAttendee) return null;

  const label = t(
    orderId
      ? 'assistant.askOrder'
      : eventId
        ? 'assistant.askEvent'
        : 'assistant.open',
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() =>
        router.push({
          pathname: '/assistant',
          params: {
            ...(eventId && { eventId }),
            ...(orderId && { orderId }),
            ...(contextTitle && { contextTitle }),
          },
        })
      }
      className="min-h-touch-target-min flex-row items-center justify-center gap-2 self-start rounded-ctl bg-primary-container px-4 active:opacity-80"
    >
      <MaterialIcons
        name="chat-bubble-outline"
        size={20}
        className="text-on-primary-container"
      />
      <Text className="font-semibold text-label-md text-on-primary-container">
        {label}
      </Text>
    </Pressable>
  );
}
