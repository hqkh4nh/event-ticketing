import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AdminMoreScreen() {
  const { t } = useTranslation();

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <View className="w-full max-w-content gap-3 self-center px-container-padding py-5">
        <Text accessibilityRole="header" className="font-bold text-display-sm text-on-surface">
          {t('admin.tabs.more')}
        </Text>
        <Link href="/admin/notifications" className="min-h-touch-target-min border-b border-outline-variant py-3 font-semibold text-on-surface">
          {t('admin.tabs.notifications')}
        </Link>
        <Link href="/admin/profile" className="min-h-touch-target-min border-b border-outline-variant py-3 font-semibold text-on-surface">
          {t('admin.tabs.profile')}
        </Link>
      </View>
    </SafeAreaView>
  );
}
