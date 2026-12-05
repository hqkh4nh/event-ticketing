import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { AssistantEntry } from '@/components/assistant/assistant-entry';
import { Button } from '@/components/ui/button';
import support from '@/i18n/locales/support-en.json';
import { DetailScreenShell } from '@/components/ui/detail-screen-shell';

const icons: Partial<Record<string, keyof typeof MaterialIcons.glyphMap>> = {
  discover: 'search', pendingPayment: 'schedule', cancelPending: 'cancel',
  ticketIssued: 'confirmation-number', ticketQr: 'qr-code-2', ticketStatus: 'verified',
  eventChanged: 'event-busy', featuredEvent: 'star-outline', expiredOrder: 'timer-off',
  paymentUnconfirmed: 'payments', findTicket: 'confirmation-number',
};

const faqIds = Object.keys(support.help.items);

export default function HelpCenterScreen() {
  const { t } = useTranslation();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const router = useRouter();
  const focused = typeof section === 'string' && faqIds.includes(section) ? section : undefined;
  const [expandedId, setExpandedId] = useState<string | null>(faqIds[0]);

  return (
    <DetailScreenShell
      title={t('support.help.title')}
      description={t('support.help.description')}
    >
      <AssistantEntry />
      {focused ? null : <View className="flex-row items-center gap-3 rounded-xl bg-primary-container p-4">
        <View className="h-11 w-11 items-center justify-center rounded-full bg-surface-container-lowest">
          <MaterialIcons name="lightbulb-outline" size={23} className="text-icon-default" />
        </View>
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-semibold text-body-md text-on-primary-container">
            {t('support.help.guideTitle')}
          </Text>
          <Text className="font-sans text-label-md leading-5 text-on-primary-container">
            {t('support.help.guideDescription')}
          </Text>
        </View>
      </View>}

      <View className="gap-3">
        <Text className="font-semibold text-headline-md text-on-surface">
          {t('support.help.faqTitle')}
        </Text>

        {focused ? <Button variant="outline" label={t('assistant.allSections')} onPress={() => router.setParams({ section: '' })} /> : null}
        {(focused ? [focused] : faqIds).map((id) => {
          const expanded = focused === id || expandedId === id;

          return (
            <View
              key={id}
              className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest"
            >
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded, disabled: !!focused }}
                disabled={!!focused}
                onPress={() => setExpandedId(expanded ? null : id)}
                className="min-h-touch-target-min flex-row items-center gap-3 p-4 active:bg-surface-container-low"
              >
                <View className="h-10 w-10 items-center justify-center rounded-full bg-surface-container-high">
                  <MaterialIcons
                    name={icons[id] ?? 'help-outline'}
                    size={21}
                    className="text-on-surface-variant"
                  />
                </View>
                <Text className="min-w-0 flex-1 font-medium text-body-md text-on-surface">
                  {t(`support.help.items.${id}.question`)}
                </Text>
                <MaterialIcons
                  name={expanded ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
                  size={23}
                  className="text-outline"
                />
              </Pressable>

              {expanded ? (
                <View className="border-t border-outline-variant bg-surface-container-low px-4 py-3">
                  <Text className="font-sans text-body-md leading-6 text-on-surface-variant">
                    {t(`support.help.items.${id}.answer`)}
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </DetailScreenShell>
  );
}
