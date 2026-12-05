
import { MaterialIcons } from '@expo/vector-icons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator, FlatList, Keyboard, KeyboardAvoidingView, Platform,
  Pressable, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { askAssistant, type AssistantAction, type AssistantChat, type AssistantResponse, type AssistantSource } from '@/lib/api/assistant';
import { formatDateTime, formatVndAmount } from '@/lib/format';
import { useAuthStore } from '@/stores/auth-store';

type Turn = { message: string; response?: AssistantResponse };
const suggested = ['discovery', 'payment', 'orders'] as const;
const emptyReply: AssistantResponse = { status: 'unavailable', answer: '', sources: [], actions: [] };

function SourceLink({ source }: { source: AssistantSource }) {
  const router = useRouter();
  const { t } = useTranslation();
  const open = () => {
    switch (source.kind) {
      case 'event': return router.push({ pathname: '/event/[id]', params: { id: source.id } });
      case 'help': return router.push({ pathname: '/support/help', params: { section: source.id } });
      case 'terms': return router.push({ pathname: '/support/terms', params: { section: source.id } });
      case 'privacy': return router.push({ pathname: '/support/privacy', params: { section: source.id } });
    }
  };
  return (
    <Pressable accessibilityRole="link" onPress={open} className="min-h-11 flex-row items-center gap-2">
      <MaterialIcons name="description" size={16} className="text-primary" />
      <Text className="min-w-0 shrink font-semibold text-label-md text-primary underline">
        {t(`assistant.source.${source.kind}`)} · {source.title}
      </Text>
    </Pressable>
  );
}

function ActionCard({ action }: { action: AssistantAction }) {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  if (action.kind === 'tickets') {
    return <Button variant="outline" label={t('tabs.tickets')} onPress={() => router.push('/tickets')} />;
  }
  const id = action.id;
  if (!id) return null;

  const money = (value: number) => value === 0 ? t('event.free') :
    t('event.price', { price: formatVndAmount(value, i18n.language) });
  return (
    <View className="gap-2 rounded-ctl border border-outline-variant bg-surface px-3 py-3">
      <Text className="font-semibold text-body-md text-on-surface">{action.title}</Text>
      {action.startAt ? (
        <Text className="font-sans text-label-md text-on-surface-variant">
          {[action.city, formatDateTime(action.startAt, i18n.language)].filter(Boolean).join(' · ')}
        </Text>
      ) : null}
      {action.expiresAt ? (
        <Text className="font-sans text-label-md text-on-surface-variant">
          {t('assistant.expires', { date: formatDateTime(action.expiresAt, i18n.language) })}
        </Text>
      ) : null}
      {action.ticketTypes?.length ? (
        <View className="gap-2">
          {action.ticketTypes.map((ticket, index) => (
            <Text key={index} className="font-sans text-label-md text-on-surface-variant">
              {ticket.name} · {money(ticket.priceVnd)} · {t('assistant.remaining', { count: ticket.quantityRemaining })}
            </Text>
          ))}
        </View>
      ) : action.minPriceVnd !== undefined ? (
        <Text className="font-sans text-label-md text-on-surface-variant">
          {t('assistant.fromPrice', { price: money(action.minPriceVnd) })}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="link"
        onPress={() => action.kind === 'payment'
          ? router.push({ pathname: '/order/[id]', params: { id } })
          : router.push({ pathname: '/event/[id]', params: { id } })}
        className="min-h-11 flex-row items-center gap-2 self-start"
      >
        <Text className="font-semibold text-label-md text-primary">
          {t(action.kind === 'payment' ? 'assistant.continuePayment' : 'assistant.viewEvent')}
        </Text>
        <MaterialIcons name="arrow-forward" size={18} className="text-primary" />
      </Pressable>
    </View>
  );
}

function ChatTurn({ turn, retry }: { turn: Turn; retry?: () => void }) {
  const { t } = useTranslation();
  const router = useRouter();
  const response = turn.response;
  const failed = response?.status === 'unavailable' || response?.status === 'rate_limited';

  return (
    <View className="mb-6 gap-3">
      <View className="max-w-[88%] self-end rounded-2xl rounded-br-sm bg-primary-container px-4 py-3">
        <Text selectable className="font-sans text-body-md text-on-primary-container">{turn.message}</Text>
      </View>
      <View className="w-full max-w-[560px] gap-3 self-start rounded-2xl rounded-tl-sm border border-outline-variant bg-surface-container-lowest p-4">
        <View className="flex-row items-center gap-2">
          <MaterialIcons name="chat-bubble-outline" size={18} className="text-primary" />
          <Text className="font-semibold text-label-md text-on-surface">{t('assistant.title')}</Text>
        </View>
        {!response ? (
          <View className="flex-row items-center gap-3" accessibilityLiveRegion="polite">
            <ActivityIndicator />
            <Text className="font-sans text-body-md text-on-surface-variant">{t('assistant.loading')}</Text>
          </View>
        ) : (
          <>
            <Text selectable accessibilityLiveRegion="polite" className="font-sans text-body-md leading-6 text-on-surface">
              {response.answer || t(`assistant.status.${response.status}`)}
            </Text>
            {response.actions.map((action) => <ActionCard key={`${action.kind}:${action.id ?? ''}`} action={action} />)}
            {response.sources.length ? (
              <View className="border-t border-outline-variant pt-3">
                <Text className="font-semibold text-label-md text-on-surface">{t('assistant.sources')}</Text>
                {response.sources.map((source) => <SourceLink key={`${source.kind}:${source.id}`} source={source} />)}
              </View>
            ) : null}
            {response.tools?.length ? (
              <Text selectable className="font-sans text-label-md text-on-surface-variant">
                {t('assistant.tools', { names: response.tools.join(', ') })}
              </Text>
            ) : null}
            {failed ? (
              <View className="flex-row flex-wrap gap-2">
                {retry ? <Button variant="outline" label={t('common.retry')} onPress={retry} /> : null}
                <Button variant="outline" label={t('support.help.title')} onPress={() => router.push('/support/help')} />
              </View>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

function Conversation({ eventId }: { eventId?: string }) {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const sending = useRef(false);
  const list = useRef<FlatList<Turn>>(null);
  const busy = turns.length > 0 && !turns.at(-1)?.response;

  const submit = async (input: string, retry = false) => {
    const message = input.trim();
    if (!message || sending.current) return;
    sending.current = true;
    Keyboard.dismiss();
    setDraft('');
    const previous = retry ? turns.slice(0, -1) : turns;
    setTurns([...previous, { message }]);
    const history = previous.flatMap(({ message: text, response }) =>
      response?.answer ? [{
        message: text,
        answer: response.answer,
        eventIds: response.actions.flatMap(({ kind, id }) => kind === 'event' && id ? [id] : []).slice(0, 3),
      }] : [],
    ).slice(-3) satisfies NonNullable<AssistantChat['history']>;
    try {
      const response = await askAssistant({ message, eventId, locale: i18n.language.startsWith('vi') ? 'vi' : 'en', history });
      setTurns([...previous, { message, response }]);
    } catch {
      setTurns([...previous, { message, response: emptyReply }]);
    } finally {
      sending.current = false;
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-surface">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="w-full max-w-content flex-1 self-center">
        <View className="min-h-16 flex-row items-center gap-3 border-b border-outline-variant px-container-padding py-2">
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={() => router.canGoBack() ? router.back() : router.replace('/')} className="h-11 w-11 items-center justify-center rounded-ctl border border-outline-variant active:bg-surface-container">
            <MaterialIcons name="arrow-back" size={22} className="text-on-surface" />
          </Pressable>
          <Text accessibilityRole="header" className="min-w-0 flex-1 font-display text-display-sm text-on-surface">{t('assistant.title')}</Text>
        </View>
        <FlatList
          ref={list}
          className="flex-1"
          contentContainerClassName="px-container-padding py-6"
          data={turns}
          keyExtractor={(_, index) => String(index)}
          renderItem={({ item, index }) => <ChatTurn turn={item} retry={index === turns.length - 1 ? () => void submit(item.message, true) : undefined} />}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: false })}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View className="gap-5">
              <View className="gap-2">
                <Text accessibilityRole="header" className="font-display text-display-md text-on-surface">{t('assistant.welcome')}</Text>
                <Text className="font-sans text-body-md leading-6 text-on-surface-variant">{t(eventId ? 'assistant.eventDescription' : 'assistant.description')}</Text>
              </View>
              <View className="border-t border-outline-variant">
                {(eventId ? ['event', 'policy', 'orders'] as const : suggested).map((key) => (
                  <Pressable key={key} accessibilityRole="button" onPress={() => void submit(t(`assistant.suggestions.${key}`))} className="min-h-touch-target-min flex-row items-center gap-3 border-b border-outline-variant py-3 active:opacity-75">
                    <Text className="min-w-0 flex-1 font-semibold text-body-md text-on-surface">{t(`assistant.suggestions.${key}`)}</Text>
                    <MaterialIcons name="arrow-forward" size={18} className="text-primary" />
                  </Pressable>
                ))}
              </View>
            </View>
          }
        />
        <View className="gap-2 border-t border-outline-variant bg-surface-container-lowest px-container-padding py-3">
          <View className="flex-row items-end gap-2">
            <TextInput
              accessibilityLabel={t('assistant.input')}
              placeholder={t('assistant.input')}
              className="min-h-12 max-h-28 flex-1 rounded-ctl border border-outline-variant bg-surface px-3 py-3 font-sans text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary"
              value={draft}
              onChangeText={setDraft}
              maxLength={800}
              multiline
            />
            <Pressable accessibilityRole="button" accessibilityLabel={t('assistant.send')} accessibilityState={{ disabled: busy || !draft.trim() }} disabled={busy || !draft.trim()} onPress={() => void submit(draft)} className="h-12 w-12 items-center justify-center rounded-ctl bg-primary active:opacity-80 disabled:opacity-50">
              <MaterialIcons name="send" size={20} className="text-on-primary" />
            </Pressable>
          </View>
          <Text className="font-sans text-label-md text-on-surface-variant">{t('assistant.notice')}</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function AssistantScreen() {
  const { eventId } = useLocalSearchParams<{ eventId?: string }>();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.isLoading);
  if (loading) return null;
  if (!token || !user) return <Redirect href="/auth/login" />;
  if (user.role !== 'ATTENDEE') return <Redirect href="/" />;
  return <Conversation key={`${user.id}:${eventId ?? ''}`} eventId={eventId} />;
}
