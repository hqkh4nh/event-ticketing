import { MaterialIcons } from '@expo/vector-icons';
import { Link, type Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LogoMark, Wordmark } from '@/components/brand/logo-mark';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTokens } from '@/hooks/use-tokens';
import { useThemeStore } from '@/stores/theme-store';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

function NavigationItems({ state, descriptors, navigation, rail = false }: TabBarProps & { rail?: boolean }) {
  const tokens = useTokens();

  return (
    <View accessibilityRole="tablist" className={rail ? 'gap-1.5' : 'h-full flex-row gap-4 lg:gap-7'}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        if (StyleSheet.flatten(options.tabBarItemStyle)?.display === 'none') return null;
        const selected = state.index === index;
        const color = selected ? tokens.primary : tokens['on-surface-variant'];
        const layout = rail ? 'min-h-12 gap-2 rounded-ctl border px-2' : 'h-full gap-1 border-b-2 px-2';
        const selection = selected ? rail ? 'border-primary bg-control-selected-bg' : 'border-primary' : 'border-transparent hover:bg-surface-container';
        return (
          <Pressable
            key={route.key}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? options.title ?? route.name}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            className={`flex-row items-center ${layout} ${selection}`}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!selected && !event.defaultPrevented) navigation.navigate(route.name, route.params);
            }}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
          >
            {options.tabBarIcon?.({ color, focused: selected, size: 18 })}
            <Text className={`font-semibold ${rail ? 'min-w-0 flex-1 text-label-md' : 'text-label-sm'} ${selected ? 'text-on-surface' : 'text-on-surface-variant'}`}>{options.title ?? route.name}</Text>
            {options.tabBarBadge ? <Text className="rounded-ctl bg-notification-bg px-1 font-bold text-xs text-notification-fg">{options.tabBarBadge}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function OperationsRail({ role, ...props }: TabBarProps & { role: 'ADMIN' | 'ORGANIZER' }) {
  const { t } = useTranslation();
  return (
    <ScrollView className="w-[220px] grow-0 border-r border-outline-variant bg-surface-container-lowest" contentContainerClassName="gap-5 px-3 pb-6 pt-5">
      <Link href={role === 'ADMIN' ? '/admin' : '/organizer'} asChild>
        <Pressable className="min-h-12 flex-row items-center gap-2 px-2">
          <LogoMark size={30} />
          <Wordmark />
        </Pressable>
      </Link>
      <Text className="px-2 font-semibold text-label-sm text-on-surface-variant">{t(`accountProfile.roles.${role}`)}</Text>
      <NavigationItems {...props} rail />
    </ScrollView>
  );
}

export function AttendeeTopBar(props: TabBarProps) {
  const { t } = useTranslation();
  const tokens = useTokens();
  const isDark = useColorScheme() === 'dark';
  const setPreference = useThemeStore((store) => store.setPreference);

  return (
    <View className="border-b border-outline-variant bg-surface">
      <View className="h-[70px] w-full max-w-wide flex-row items-center justify-between self-center px-container-padding">
        <Link href="/" asChild>
          <Pressable className="min-h-11 flex-row items-center gap-2">
            <LogoMark size={32} />
            <Wordmark className="text-display-sm" />
          </Pressable>
        </Link>
        <NavigationItems {...props} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(isDark ? 'profile.themes.light' : 'profile.themes.dark')}
          className="h-11 w-11 items-center justify-center rounded-ctl border border-outline bg-surface-container-lowest hover:bg-surface-container active:bg-surface-container-high"
          onPress={() => void setPreference(isDark ? 'light' : 'dark').catch(() => undefined)}
        >
          <MaterialIcons name={isDark ? 'light-mode' : 'dark-mode'} color={tokens['on-surface']} size={20} />
        </Pressable>
      </View>
    </View>
  );
}
