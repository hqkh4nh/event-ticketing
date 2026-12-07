import '@/global.css';
import '@/i18n';
import '@/design/css-interop';

import {
  BeVietnamPro_400Regular,
  BeVietnamPro_500Medium,
  BeVietnamPro_600SemiBold,
  BeVietnamPro_700Bold,
  useFonts,
} from '@expo-google-fonts/be-vietnam-pro';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono';
import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { focusManager, QueryClientProvider } from '@tanstack/react-query';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppState, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AssistantWidget } from '@/components/assistant/assistant-widget';
import { LaunchSplash } from '@/components/brand/launch-splash';
import { themes } from '@/design/themes';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTokens } from '@/hooks/use-tokens';
import { queryClient } from '@/lib/query/query-client';
import { useAuthStore } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';
import { useThemeStore } from '@/stores/theme-store';

void SplashScreen.preventAutoHideAsync();

const webPageTitles: Record<string, string> = {
  '/': 'tabs.explore',
  '/tickets': 'tabs.tickets',
  '/notifications': 'tabs.notifications',
  '/profile': 'tabs.profile',
  '/auth/login': 'auth.login.title',
  '/auth/register': 'auth.register.title',
  '/auth/staff-connect': 'auth.staffConnect.title',
  '/event': 'event.pageTitle',
  '/order': 'order.pageTitle',
  '/organizer': 'organizer.overview.title',
  '/organizer/events': 'organizer.title',
  '/organizer/notifications': 'tabs.notifications',
  '/organizer/profile': 'organizer.tabs.account',
  '/admin': 'admin.tabs.overview',
  '/admin/accounts': 'admin.accounts.title',
  '/admin/events': 'admin.tabs.events',
  '/admin/withdrawals': 'admin.tabs.withdrawals',
  '/admin/notifications': 'tabs.notifications',
  '/admin/profile': 'tabs.profile',
  '/admin/payments/review': 'admin.overview.paymentReviewQueueTitle',
  '/scanner': 'scanner.title',
  '/scanner/scan': 'scanner.scanTitle',
};

export default function RootLayout() {
  const { t } = useTranslation();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const tokens = useTokens();
  const hydrateAuth = useAuthStore((state) => state.hydrate);
  const hydrateLanguage = useLanguageStore((state) => state.hydrate);
  const language = useLanguageStore((state) => state.language);
  const hydrateTheme = useThemeStore((state) => state.hydrate);
  const isAuthLoading = useAuthStore((s) => s.isLoading);
  const isThemeLoading = useThemeStore((state) => state.isLoading);
  const token = useAuthStore((state) => state.token);
  const pathname = usePathname();
  const [launchState, setLaunchState] = useState<'pending' | 'show' | 'complete'>(
    'pending',
  );

  const [fontsLoaded, fontError] = useFonts({
    BeVietnamPro_400Regular,
    BeVietnamPro_500Medium,
    BeVietnamPro_600SemiBold,
    BeVietnamPro_700Bold,
    // Space Grotesk carries the display voice; it covers Vietnamese, so it is
    // safe on event titles. JetBrains Mono is reserved for the ticket code.
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    JetBrainsMono_500Medium,
  });

  // React Navigation is configured with values rather than classes, and its
  // stock themes carry their own palette. Feeding it our tokens stops screen
  // transitions from flashing a colour that exists nowhere in the design.
  const navigationTheme = useMemo(() => {
    const base = colorScheme === 'dark' ? DarkTheme : DefaultTheme;

    return {
      ...base,
      colors: {
        ...base.colors,
        primary: tokens.primary,
        background: tokens.surface,
        card: tokens['surface-container-lowest'],
        text: tokens['on-surface'],
        border: tokens['outline-variant'],
      },
    };
  }, [colorScheme, tokens]);

  useEffect(() => {
    void hydrateAuth();
    void hydrateLanguage();
    void hydrateTheme();
  }, [hydrateAuth, hydrateLanguage, hydrateTheme]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      document.documentElement.lang = language;
      document.documentElement.style.colorScheme = colorScheme;
      const parentPath = pathname.slice(0, pathname.lastIndexOf('/'));
      const title = webPageTitles[pathname] ?? webPageTitles[parentPath];
      document.title = title ? `${t(title)} · eTicket` : 'eTicket';
    }
  }, [colorScheme, language, pathname, t]);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    focusManager.setFocused(AppState.currentState === 'active');
    const subscription = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active');
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (
      (fontsLoaded || fontError) &&
      !isAuthLoading &&
      !isThemeLoading &&
      launchState === 'pending'
    ) {
      setLaunchState(token || pathname !== '/' ? 'complete' : 'show');
    }
  }, [fontError, fontsLoaded, isAuthLoading, isThemeLoading, launchState, pathname, token]);

  useEffect(() => {
    if (
      (fontsLoaded || fontError) &&
      !isAuthLoading &&
      !isThemeLoading &&
      launchState !== 'pending'
    ) {
      void SplashScreen.hideAsync();
    }
  }, [fontError, fontsLoaded, isAuthLoading, isThemeLoading, launchState]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <ThemeProvider value={navigationTheme}>
          {/* Supplies every colour variable to the tree below. NativeWind
              resolves variables through context, so anything rendered outside
              this View, such as a portal, would see no theme at all. */}
          <View style={themes[colorScheme]} className="flex-1 bg-surface">
            {launchState !== 'pending' ? (
              <View className={launchState === 'show' ? 'hidden' : 'flex-1'}>
                <AssistantWidget>
                  <Stack screenOptions={{ headerShown: false }} />
                </AssistantWidget>
              </View>
            ) : null}
            {launchState === 'show' ? (
              <View className="absolute inset-0">
                <LaunchSplash onComplete={() => setLaunchState('complete')} />
              </View>
            ) : null}
          </View>
        </ThemeProvider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
