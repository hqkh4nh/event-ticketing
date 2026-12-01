import { MaterialIcons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { LogoMark } from '@/components/brand/logo-mark';
import { EmptyState } from '@/components/ui/empty-state';
import { getScannerEvents, scannerKeys } from '@/lib/api/scanner';
import { toUserMessage } from '@/lib/api/error-message';
import { formatDateTime } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';

export default function ScannerHomeScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const signOut = useAuthStore((state) => state.signOut);

  const eventsQuery = useQuery({
    queryKey: scannerKeys.events(),
    queryFn: getScannerEvents,
  });
  const events = eventsQuery.data ?? [];

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <View className="w-full max-w-content flex-1 self-center">
        <View className="flex-row items-center justify-between border-b border-outline-variant px-container-padding py-4">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <LogoMark size={30} />
            <Text accessibilityRole="header" className="shrink font-display text-display-sm text-on-surface lg:text-display-lg">{t('scanner.title')}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('scanner.signOut')}
            onPress={() => void signOut()}
            className="h-12 w-12 items-center justify-center rounded-ctl border border-outline-variant active:bg-surface-container"
          >
            <MaterialIcons name="logout" size={24} className="text-on-surface-variant" />
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerClassName="gap-3 px-container-padding py-6"
        >
          {eventsQuery.isPending ? (
            <View className="items-center py-16">
              <ActivityIndicator className="text-icon-default" />
            </View>
          ) : eventsQuery.isError ? (
            <EmptyState
              icon="cloud-off"
              title={t('scanner.loadErrorTitle')}
              description={toUserMessage(eventsQuery.error, t)}
              action={
                <Button
                  icon="refresh"
                  label={t('common.retry')}
                  onPress={() => void eventsQuery.refetch()}
                />
              }
            />
          ) : events.length === 0 ? (
            <EmptyState
              icon="qr-code-scanner"
              title={t('scanner.emptyTitle')}
              description={t('scanner.emptyDescription')}
            />
          ) : (
            <>
              <Text className="font-sans text-label-md text-on-surface-variant">
                {t('scanner.subtitle')}
              </Text>
              {events.map((event) => (
                <Pressable
                  key={event.id}
                  accessibilityRole="button"
                  onPress={() => router.push(`/scanner/scan/${event.id}`)}
                  className="min-h-20 flex-row items-center gap-3 rounded-ctl border border-outline-variant bg-surface-container-lowest px-4 py-4 active:bg-surface-container"
                >
                  <MaterialIcons
                    name="qr-code-scanner"
                    size={24}
                    className="text-primary"
                  />
                  <View className="flex-1 gap-0.5">
                    <Text
                      className="font-semibold text-body-md text-on-surface"
                    >
                      {event.title}
                    </Text>
                    <Text
                      className="font-sans text-label-md text-on-surface-variant"
                    >
                      {formatDateTime(event.startAt, i18n.language)} {' · '} {event.venue}
                    </Text>
                  </View>
                  <MaterialIcons
                    name="chevron-right"
                    size={24}
                    className="text-on-surface-variant"
                  />
                </Pressable>
              ))}
            </>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
