import { MaterialIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { NumericText } from '@/components/ui/numeric-text';
import type { TicketTypeSummary } from '@/lib/api/events';
import { formatVndAmount } from '@/lib/format';

export function TicketTypeRow({
  ticketType,
  quantity,
  disabled = false,
  compact = false,
  onChange,
}: {
  ticketType: TicketTypeSummary;
  quantity: number;
  disabled?: boolean;
  compact?: boolean;
  onChange: (next: number) => void;
}) {
  const { t, i18n } = useTranslation();

  const soldOut = ticketType.quantityRemaining === 0;
  const isSelected = quantity > 0;

  return (
    <View
      className={[
        'flex-row items-center justify-between gap-4',
        compact
          ? 'border-b border-outline-variant py-3'
          : 'rounded-lg border p-4',
        // Selection is a primary action, so it wears the primary colour. This
        // row used to turn crimson when picked, which set the secondary colour
        // up as a rival accent on the one screen that sells the ticket.
        compact
          ? ''
          : isSelected
            ? 'border-primary bg-primary/5'
            : 'border-outline-variant bg-surface-container-lowest',
        soldOut ? 'opacity-50' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <View className="min-w-0 flex-1 gap-1">
        <Text className="font-semibold text-body-lg text-on-surface">
          {ticketType.name}
        </Text>

        <NumericText className="font-semibold text-body-md text-on-surface">
          {ticketType.priceVnd === 0
            ? t('event.free')
            : t('event.price', {
                price: formatVndAmount(ticketType.priceVnd, i18n.language),
              })}
        </NumericText>

        <Text className="font-sans text-label-sm text-on-surface-variant">
          {soldOut
            ? t('event.soldOut')
            : t('event.remaining', { remaining: ticketType.quantityRemaining })}
        </Text>
      </View>

      {soldOut ? null : (
        <View className="flex-row items-center gap-3">
          <StepperButton
            icon="remove"
            label={t('event.decrease', { name: ticketType.name })}
            disabled={disabled || quantity === 0}
            onPress={() => onChange(quantity - 1)}
          />

          <NumericText className="min-w-6 text-center font-semibold text-body-md text-on-surface">
            {quantity}
          </NumericText>

          <StepperButton
            icon="add"
            label={t('event.increase', { name: ticketType.name })}
            disabled={disabled || quantity >= ticketType.quantityRemaining}
            onPress={() => onChange(quantity + 1)}
          />
        </View>
      )}
    </View>
  );
}

function StepperButton({
  icon,
  label,
  disabled,
  onPress,
}: {
  icon: 'add' | 'remove';
  label: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      // Drawn at 36px so the two steppers and the count still fit beside the
      // ticket name, but padded out to the 48px target DESIGN.md requires.
      hitSlop={6}
      className={[
        'h-9 w-9 items-center justify-center rounded-full border border-outline active:scale-95',
        disabled ? 'opacity-30' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <MaterialIcons name={icon} size={18} className="text-on-surface" />
    </Pressable>
  );
}
