import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, Text } from 'react-native';

type DiscoveryHeaderProps = {
  selectedCity: string | null;
  condensed?: boolean;
  iconOnly?: boolean;
  onOpenCityPicker: () => void;
};

export function DiscoveryHeader({
  selectedCity,
  condensed = false,
  iconOnly = false,
  onOpenCityPicker,
}: DiscoveryHeaderProps) {
  const { t } = useTranslation();
  const cityLabel = selectedCity ?? t('home.anyLocation');

  return (
    <Pressable
      accessibilityLabel={t('home.selectedCity', { city: cityLabel })}
      accessibilityRole="button"
      className={`min-h-touch-target-min flex-row items-center gap-1.5 rounded-ctl border border-outline bg-surface-container-lowest px-3 active:bg-surface-container ${condensed ? 'max-w-[46%]' : 'w-full'}`}
      onPress={onOpenCityPicker}
    >
      <MaterialIcons name="location-on" size={18} className="text-icon-default" />
      {!iconOnly ? (
        <Text numberOfLines={1} className="shrink font-medium text-label-sm text-on-surface">
          {cityLabel}
        </Text>
      ) : null}
      <MaterialIcons name="keyboard-arrow-down" size={18} className="text-on-surface-variant" />
    </Pressable>
  );
}
