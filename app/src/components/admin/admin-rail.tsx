import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Link, type Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { LogoMark, Wordmark } from '@/components/brand/logo-mark';
import { useTokens } from '@/hooks/use-tokens';
import { useAuthStore } from '@/stores/auth-store';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];
const GROUPS = [
  { label: 'platform', routes: ['index', 'accounts', 'events'] },
  { label: 'finance', routes: ['withdrawals'] },
  { label: 'activity', routes: ['notifications'] },
] as const;

export function AdminRail({ state, descriptors, navigation }: TabBarProps) {
  const { t } = useTranslation();
  const tokens = useTokens();

  return (
    <View className="w-[220px] grow-0 border-r border-outline-variant bg-surface-container-lowest">
      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-3 py-5">
        <Link href="/admin" asChild>
          <Pressable className="min-h-12 flex-row items-center gap-2 px-2" accessibilityLabel={t('admin.tabs.overview')}>
            <LogoMark size={30} />
            <Wordmark />
          </Pressable>
        </Link>
        <View role="navigation" accessibilityLabel={t('admin.role')} className="gap-5">
          {GROUPS.map(({ label, routes }) => (
            <View key={label} className="gap-1">
              <Text className="px-2 pb-1 font-semibold text-label-sm text-on-surface-variant">
                {t('admin.rail.' + label)}
              </Text>
              {routes.map((name) => {
                const route = state.routes.find((item) => item.name === name);
                if (!route) return null;

                const { options } = descriptors[route.key];
                const selected = state.routes[state.index]?.key === route.key;
                const color = selected ? tokens.primary : tokens['on-surface-variant'];

                return (
                  <Pressable
                    key={route.key}
                    accessibilityRole="button"
                    accessibilityLabel={options.tabBarBadge ? options.title + ', ' + options.tabBarBadge : options.title}
                    aria-current={selected ? 'page' : undefined}
                    className={'min-h-11 flex-row items-center gap-2 rounded-ctl px-2 ' + (selected ? 'bg-control-selected-bg' : 'hover:bg-surface-container active:bg-surface-container-high')}
                    onPress={() => {
                      const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                      if (!selected && !event.defaultPrevented) navigation.navigate(route.name, route.params);
                    }}
                    onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
                  >
                    {options.tabBarIcon?.({ color, focused: selected, size: 18 })}
                    <Text className={'min-w-0 flex-1 font-semibold text-label-md ' + (selected ? 'text-on-primary-container' : 'text-on-surface')}>
                      {options.title}
                    </Text>
                    {options.tabBarBadge ? (
                      <Text className={'rounded-ctl px-1 font-semibold text-xs ' + (name === 'notifications' ? 'bg-notification-bg text-notification-fg' : 'bg-status-neutral-bg text-status-neutral-fg')}>
                        {options.tabBarBadge}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
              {label === 'finance' ? (
                <Link href="/admin/payments/review" asChild>
                  <Pressable className="min-h-11 flex-row items-center gap-2 rounded-ctl px-2 hover:bg-surface-container active:bg-surface-container-high">
                    <View className="w-8 items-center"><MaterialIcons name="receipt-long" size={18} color={tokens['on-surface-variant']} /></View>
                    <Text className="min-w-0 flex-1 font-semibold text-label-md text-on-surface">{t('admin.rail.payments')}</Text>
                  </Pressable>
                </Link>
              ) : null}
            </View>
          ))}
        </View>
      </ScrollView>
      <View className="border-t border-outline-variant p-3">
        <AdminAccountLink selected={state.routes[state.index]?.name === 'profile'} />
      </View>
    </View>
  );
}

export function AdminAccountLink({ selected = false }: { selected?: boolean }) {
  const { t } = useTranslation();
  const user = useAuthStore((store) => store.user);
  const name = user?.fullName?.trim() || t('admin.role');
  const initials = name.split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase();

  return (
    <Link href="/admin/profile" asChild>
      <Pressable
        accessibilityLabel={t('admin.rail.account', { name })}
        aria-current={selected ? 'page' : undefined}
        className={'min-h-14 flex-row items-center gap-2 rounded-ctl p-2 ' + (selected ? 'bg-control-selected-bg' : 'hover:bg-surface-container active:bg-surface-container-high')}
      >
        <View className="h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-surface-container">
          {user?.avatarUrl ? <Image source={user.avatarUrl} contentFit="cover" style={{ width: '100%', height: '100%' }} /> :
            <Text className="font-semibold text-label-sm text-icon-default">{initials}</Text>}
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text numberOfLines={1} className="font-semibold text-label-md text-on-surface">{name}</Text>
          <Text className="font-sans text-label-sm text-on-surface-variant">{t('admin.role')}</Text>
        </View>
        <MaterialIcons name="chevron-right" size={17} className="text-on-surface-variant" />
      </Pressable>
    </Link>
  );
}
