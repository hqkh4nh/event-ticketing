import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

import {
  getUnreadNotificationCount,
  NOTIFICATIONS_POLL_INTERVAL_MS,
  notificationsKeys,
} from '@/lib/api/notifications';
import { useAuthStore } from '@/stores/auth-store';

export function NotificationBell() {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const enabled = useAuthStore((state) => Boolean(state.token) && state.user?.role === 'ADMIN');
  const { data } = useQuery({
    queryKey: notificationsKeys.unread(),
    queryFn: getUnreadNotificationCount,
    enabled,
    refetchInterval: NOTIFICATIONS_POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
  const count = data?.count ?? 0;

  if (!enabled) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0
        ? t('notifications.unreadCount', { count })
        : t('notifications.title')}
      onPress={() => {
        if (pathname !== '/admin/notifications') router.navigate('/admin/notifications');
      }}
      className="relative h-11 w-11 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest hover:bg-surface-container active:bg-surface-container"
    >
      <MaterialIcons name="notifications-none" size={24} className="text-on-surface" />
      {count > 0 ? (
        <Text
          accessible={false}
          className="absolute -right-1 -top-1 min-h-5 min-w-5 overflow-hidden rounded-full bg-notification-bg px-1 text-center font-semibold text-label-sm text-notification-fg"
        >
          {count > 99 ? '99+' : count}
        </Text>
      ) : null}
    </Pressable>
  );
}
