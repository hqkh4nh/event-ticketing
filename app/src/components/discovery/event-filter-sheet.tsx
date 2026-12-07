import { MaterialIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Platform, Pressable, type PressableProps, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategorySelector } from '@/components/discovery/category-selector';
import { themes } from '@/design/themes';
import { useColorScheme } from '@/hooks/use-color-scheme';
import {
  DEFAULT_DISCOVERY_FILTERS,
  type CategoryFilter,
  type DiscoveryFilters,
  type PriceFilter,
  type SortOption,
  type TimeFilter,
} from '@/lib/discovery';

type EventFilterSheetProps = {
  visible: boolean;
  category?: CategoryFilter;
  value: DiscoveryFilters;
  onApply: (value: DiscoveryFilters, category: CategoryFilter) => void;
  onClose: () => void;
};

const TIME_OPTIONS: readonly TimeFilter[] = ['ALL', 'TODAY', 'THIS_WEEK', 'WEEKEND'];
const PRICE_OPTIONS: readonly PriceFilter[] = ['ALL', 'FREE', 'PAID'];
const SORT_OPTIONS: readonly SortOption[] = ['SOONEST', 'PRICE_ASC', 'PRICE_DESC'];

export function EventFilterSheet({
  visible,
  category,
  value,
  onApply,
  onClose,
}: EventFilterSheetProps) {
  const { t } = useTranslation();
  const colorScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [draftCategory, setDraftCategory] = useState<CategoryFilter>(category ?? 'ALL');
  const [draft, setDraft] = useState<DiscoveryFilters>(value);

  useEffect(() => {
    if (visible) {
      setDraft(value);
      setDraftCategory(category ?? 'ALL');
    }
  }, [category, value, visible]);

  const reset = () => {
    setDraft(DEFAULT_DISCOVERY_FILTERS);
    setDraftCategory('ALL');
  };

  const apply = () => {
    onApply(draft, draftCategory);
    onClose();
  };

  return (
    <Modal
      aria-label={t('home.filters.title')}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View className="flex-1 justify-end">
        <Pressable
          aria-hidden
          accessible={false}
          tabIndex={-1}
          className="absolute inset-0 bg-media-overlay/50"
          onPress={onClose}
        />

        <SafeAreaView
          accessibilityViewIsModal
          edges={['bottom']}
          style={[themes[colorScheme], { maxHeight: '80%' }]}
          className="w-full overflow-hidden rounded-t-xl bg-surface"
        >
          <View className="min-h-touch-target-min flex-row items-center justify-between border-b border-outline-variant px-container-padding py-2">
            <Text className="flex-1 font-semibold text-headline-md text-on-surface">
              {t('home.filters.title')}
            </Text>
            <Pressable
              accessibilityLabel={t('common.cancel')}
              accessibilityRole="button"
              className="h-touch-target-min w-touch-target-min items-center justify-center rounded-full active:bg-surface-container"
              onPress={onClose}
            >
              <MaterialIcons name="close" size={24} className="text-on-surface" />
            </Pressable>
          </View>

          <ScrollView className="shrink" contentContainerClassName="gap-6 px-container-padding py-5">
            {category !== undefined ? <CategorySelector value={draftCategory} onChange={setDraftCategory} /> : null}
            <DiscoveryFilterControls value={draft} onChange={setDraft} />
          </ScrollView>

          <View className="flex-row gap-3 border-t border-outline-variant px-container-padding py-3">
            <Pressable
              accessibilityLabel={t('home.filters.reset')}
              accessibilityRole="button"
              className="h-cta-height flex-1 items-center justify-center rounded-ctl border border-primary active:opacity-80"
              onPress={reset}
            >
              <Text className="font-semibold text-body-md text-primary">
                {t('home.filters.reset')}
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel={t('home.filters.apply')}
              accessibilityRole="button"
              className="h-cta-height flex-1 items-center justify-center rounded-ctl bg-primary active:opacity-80"
              onPress={apply}
            >
              <Text className="font-semibold text-body-md text-on-primary">
                {t('home.filters.apply')}
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

type FilterValue = TimeFilter | PriceFilter | SortOption;

export function DiscoveryFilterControls({
  value,
  onChange,
  compact = false,
}: {
  value: DiscoveryFilters;
  onChange: (value: DiscoveryFilters) => void;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <>
      <FilterSection compact={compact} label={t('home.filters.time.label')} onSelect={(time) => onChange({ ...value, time })} options={TIME_OPTIONS} selected={value.time} translationPrefix="home.filters.time" />
      <FilterSection compact={compact} label={t('home.filters.price.label')} onSelect={(price) => onChange({ ...value, price })} options={PRICE_OPTIONS} selected={value.price} translationPrefix="home.filters.price" />
      <FilterSection compact={compact} label={t('home.filters.sort.label')} onSelect={(sort) => onChange({ ...value, sort })} options={SORT_OPTIONS} selected={value.sort} translationPrefix="home.filters.sort" />
    </>
  );
}

type FilterSectionProps<TValue extends FilterValue> = {
  compact: boolean;
  label: string;
  options: readonly TValue[];
  selected: TValue;
  translationPrefix: string;
  onSelect: (value: TValue) => void;
};

function FilterSection<TValue extends FilterValue>({
  compact,
  label,
  onSelect,
  options,
  selected,
  translationPrefix,
}: FilterSectionProps<TValue>) {
  const { t } = useTranslation();

  return (
    <View accessibilityLabel={label} accessibilityRole="radiogroup" className="gap-2">
      <Text className={`font-semibold text-on-surface ${compact ? 'text-label-md' : 'text-body-lg'}`}>{label}</Text>
      <View className={compact ? 'flex-row flex-wrap gap-1.5' : 'gap-2'}>
        {options.map((option, index) => {
          const isSelected = option === selected;
          const optionLabel = t(`${translationPrefix}.${option}`);
          const webKeyboard = Platform.OS === 'web' ? {
            tabIndex: isSelected ? 0 as const : -1 as const,
            onKeyDown(event: Parameters<NonNullable<PressableProps['onKeyDown']>>[0]) {
              const key = event.nativeEvent.key;
              if (key === ' ') {
                event.preventDefault();
                onSelect(option);
                return;
              }
              const direction = key === 'ArrowRight' || key === 'ArrowDown' ? 1
                : key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 0;
              if (!direction) return;
              event.preventDefault();
              const next = (index + direction + options.length) % options.length;
              onSelect(options[next]);
              if (event.currentTarget instanceof HTMLElement) {
                event.currentTarget.closest('[role="radiogroup"]')
                  ?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
              }
            },
          } : {};

          return (
            <Pressable
              key={option}
              accessibilityLabel={optionLabel}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              aria-checked={isSelected}
              {...webKeyboard}
              className={[
                `flex-row items-center rounded-ctl border active:bg-surface-container ${compact ? 'min-h-9 px-2 py-1' : 'min-h-touch-target-min gap-3 px-4 py-2'}`,
                isSelected
                  ? 'border-primary bg-control-selected-bg'
                  : 'border-outline-variant bg-surface-container-lowest',
              ].join(' ')}
              onPress={() => onSelect(option)}
            >
              {!compact ? <View
                className={[
                  'h-5 w-5 items-center justify-center rounded-full border',
                  isSelected ? 'border-primary bg-primary' : 'border-outline',
                ].join(' ')}
              >
                {isSelected ? <MaterialIcons name="check" size={15} className="text-on-primary" /> : null}
              </View> : null}
              <Text
                className={[
                  compact ? 'font-medium text-xs' : 'flex-1 font-medium text-body-md',
                  isSelected ? 'text-on-primary-container' : 'text-on-surface',
                ].join(' ')}
              >
                {optionLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
