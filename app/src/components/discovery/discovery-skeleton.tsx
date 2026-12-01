import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

function SkeletonBlock({ className }: { className: string }) {
  return <View className={`rounded-ctl bg-surface-container ${className}`} />;
}

function ResultPlaceholder() {
  return (
    <View className="min-h-24 flex-row items-center gap-3 border-b border-outline-variant py-2">
      <SkeletonBlock className="h-20 w-20" />
      <View className="flex-1 gap-2">
        <SkeletonBlock className="h-5 w-4/5" />
        <SkeletonBlock className="h-4 w-3/5" />
        <SkeletonBlock className="h-4 w-1/3" />
      </View>
    </View>
  );
}

export function DiscoverySkeleton() {
  const { t } = useTranslation();

  return (
    <View accessibilityLabel={t('home.loading')} accessibilityRole="progressbar" className="gap-6 md:flex-row md:items-start">
      <View className="gap-3 md:flex-1">
        <SkeletonBlock className="h-7 w-32" />
        <SkeletonBlock className="h-40" />
        <SkeletonBlock className="h-5 w-4/5" />
        <SkeletonBlock className="h-4 w-2/5" />
      </View>
      <View className="gap-3 md:flex-1">
        <SkeletonBlock className="h-7 w-40" />
        <ResultPlaceholder />
        <ResultPlaceholder />
      </View>
    </View>
  );
}
