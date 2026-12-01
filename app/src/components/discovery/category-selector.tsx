import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import type { CategoryFilter } from '@/lib/discovery';

type CategorySelectorProps = {
  value: CategoryFilter;
  wrap?: boolean;
  compact?: boolean;
  onChange: (value: CategoryFilter) => void;
};

const CATEGORIES: readonly CategoryFilter[] = [
  'ALL',
  'MUSIC',
  'TECH',
  'ART',
  'SPORT',
  'WORKSHOP',
];

export function CategorySelector({ value, onChange, wrap = false, compact = false }: CategorySelectorProps) {
  const { t } = useTranslation();

  const options = CATEGORIES.map((category) => {
    const selected = category === value;
    const label =
      category === 'ALL' ? t('home.allCategories') : t(`event.category.${category}`);

    return (
      <Pressable
        key={category}
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        aria-pressed={selected}
        className={[
          `items-center justify-center rounded-ctl active:bg-surface-container ${compact ? 'min-h-9 border px-2' : 'min-h-touch-target-min min-w-11 border-b-2 px-3'}`,
          selected
            ? 'border-primary bg-primary-container'
            : compact ? 'border-outline-variant' : 'border-transparent',
        ].join(' ')}
        onPress={() => onChange(category)}
      >
        <Text
          className={[
            compact ? 'font-medium text-xs' : 'font-semibold text-label-md',
            selected ? 'text-on-primary-container' : 'text-on-surface-variant',
          ].join(' ')}
        >
          {label}
        </Text>
      </Pressable>
    );
  });

  return wrap ? (
    <View className="flex-row flex-wrap gap-2">{options}</View>
  ) : (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 pr-container-padding">
      {options}
    </ScrollView>
  );
}
