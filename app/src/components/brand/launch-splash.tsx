import { MaterialIcons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LogoMark, Wordmark } from '@/components/brand/logo-mark';

type Props = {
  onComplete: () => void;
};

const illustration = require('../../../assets/images/launch-event-illustration.png');

export function LaunchSplash({ onComplete }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const illustrationHeight = Math.min(460, Math.round(height * 0.33));

  return (
    <View className="flex-1 bg-surface-container-lowest">
      <ScrollView className="w-full max-w-content self-center" contentContainerClassName="flex-grow justify-center px-container-padding">
        <View className="justify-end" style={{ height: insets.top + 52 }}>
          <View className="flex-row items-center gap-2">
            <LogoMark size={30} />
            <Wordmark className="text-headline-md" />
          </View>
        </View>

        <View className="items-center justify-center">
          <Image
            source={illustration}
            contentFit="contain"
            style={{ height: illustrationHeight, width: '100%' }}
          />
        </View>

        <View className="items-center gap-2 pb-5">
          <Text className={`max-w-md text-center font-display text-on-surface ${height < 640 ? 'text-display-sm' : 'text-display-lg'}`}>
            {t('launch.title')}
          </Text>
          <Text className="max-w-md text-center font-sans text-body-md leading-6 text-on-surface-variant">
            {t('launch.body')}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('launch.start')}
          onPress={onComplete}
          className="h-cta-height flex-row items-center justify-center gap-2 rounded-ctl bg-primary px-6 active:scale-[0.98]"
          style={{ marginBottom: 8 }}
        >
          <Text className="font-semibold text-body-md text-on-primary">{t('launch.start')}</Text>
          <MaterialIcons name="arrow-forward" size={22} className="text-on-primary" />
        </Pressable>
        <View className="flex-row flex-wrap justify-center gap-x-5" style={{ paddingBottom: insets.bottom + 12 }}>
          <Link href="/auth/login" onPress={onComplete} className="min-h-touch-target-min py-3 font-semibold text-primary">{t('auth.login.title')}</Link>
          <Link href="/auth/staff-connect" onPress={onComplete} className="min-h-touch-target-min py-3 font-semibold text-primary">{t('auth.login.goStaffConnect')}</Link>
        </View>
      </ScrollView>
    </View>
  );
}
