import { MaterialIcons } from '@expo/vector-icons';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CheckoutCard } from '@/components/assistant/checkout-card';
import { Button } from '@/components/ui/button';
import {
  askAssistant,
  type AssistantAction,
  type AssistantChat,
  type AssistantResponse,
  type AssistantSource,
} from '@/lib/api/assistant';
import { formatDateTime, formatVndAmount } from '@/lib/format';
import {
  useAssistantSession,
  type AssistantContext,
  type AssistantTurn,
} from '@/stores/assistant-session';
import { useAuthStore } from '@/stores/auth-store';

const emptyTurns: AssistantTurn[] = [];
const emptyReply: AssistantResponse = {
  status: 'unavailable',
  answer: '',
  sources: [],
  actions: [],
};

function SourceLink({ source }: { source: AssistantSource }) {
  const router = useRouter();
  const { t } = useTranslation();
  const open = () => {
    switch (source.kind) {
      case 'event':
        return router.push({
          pathname: '/event/[id]',
          params: { id: source.id },
        });
      case 'help':
        return router.push({
          pathname: '/support/help',
          params: { section: source.id },
        });
      case 'terms':
        return router.push({
          pathname: '/support/terms',
          params: { section: source.id },
        });
      case 'privacy':
        return router.push({
          pathname: '/support/privacy',
          params: { section: source.id },
        });
    }
  };
  return (
    <Pressable
      accessibilityRole="link"
      onPress={open}
      className="min-h-11 flex-row items-center gap-2"
    >
      <MaterialIcons name="description" size={16} className="text-primary" />
      <Text className="min-w-0 shrink font-semibold text-label-md text-primary underline">
        {t(`assistant.source.${source.kind}`)} · {source.title}
      </Text>
    </Pressable>
  );
}

function ActionCard({
  action,
  turnId,
}: {
  action: AssistantAction;
  turnId: number;
}) {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const [choosingTickets, setChoosingTickets] = useState(false);
  if (action.kind === 'tickets') {
    return (
      <Button
        variant="outline"
        label={t('tabs.tickets')}
        onPress={() => router.push('/tickets')}
      />
    );
  }
  const id = action.id;
  if (!id) return null;

  if (action.kind === 'payment') {
    return (
      <View className="gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
        <Text className="font-semibold text-body-md text-on-surface">
          {action.title}
        </Text>
        {action.expiresAt ? (
          <Text className="font-sans text-label-md text-on-surface-variant">
            {t('assistant.expires', {
              date: formatDateTime(action.expiresAt, i18n.language),
            })}
          </Text>
        ) : null}
        <Button
          label={t('assistant.continuePayment')}
          onPress={() =>
            router.push({ pathname: '/order/[id]', params: { id } })
          }
        />
      </View>
    );
  }

  if (action.kind === 'checkout' || choosingTickets) {
    return (
      <CheckoutCard
        turnId={turnId}
        eventId={id}
        title={action.title}
        selection={action.selection}
        onClose={choosingTickets ? () => setChoosingTickets(false) : undefined}
      />
    );
  }

  const money = (value: number) =>
    value === 0
      ? t('event.free')
      : t('event.price', { price: formatVndAmount(value, i18n.language) });
  const canChoose =
    !action.ticketTypes?.length ||
    action.ticketTypes.some(({ quantityRemaining }) => quantityRemaining > 0);

  return (
    <View className="gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-4">
      <View className="gap-1">
        <Text className="font-semibold text-body-lg text-on-surface">
          {action.title}
        </Text>
        {action.startAt ? (
          <Text className="font-sans text-label-md text-on-surface-variant">
            {[action.city, formatDateTime(action.startAt, i18n.language)]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        ) : null}
      </View>
      {action.ticketTypes?.length ? (
        <View className="gap-2">
          {action.ticketTypes.map((ticket) => (
            <Text
              key={ticket.id}
              className="font-sans text-label-md text-on-surface-variant"
            >
              {ticket.name} · {money(ticket.priceVnd)} ·{' '}
              {t('assistant.remaining', { count: ticket.quantityRemaining })}
            </Text>
          ))}
        </View>
      ) : action.minPriceVnd !== undefined ? (
        <Text className="font-semibold text-label-md text-on-surface">
          {t('assistant.fromPrice', { price: money(action.minPriceVnd) })}
        </Text>
      ) : null}
      <View className="flex-row flex-wrap items-center gap-2">
        {canChoose ? (
          <Button
            variant="outline"
            label={t('event.chooseTickets')}
            onPress={() => setChoosingTickets(true)}
          />
        ) : null}
        <Button
          variant="ghost"
          label={t('assistant.viewEvent')}
          onPress={() =>
            router.push({ pathname: '/event/[id]', params: { id } })
          }
        />
      </View>
    </View>
  );
}

function ChatTurn({
  turn,
  retry,
}: {
  turn: AssistantTurn;
  retry?: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const response = turn.response;
  const failed =
    response?.status === 'unavailable' || response?.status === 'rate_limited';

  return (
    <View className="mb-7 gap-4">
      <View className="max-w-[88%] self-end rounded-2xl rounded-br-sm bg-primary-container px-4 py-3">
        <Text
          selectable
          className="font-sans text-body-md text-on-primary-container"
        >
          {turn.message}
        </Text>
      </View>
      <View className="w-full max-w-[600px] gap-3 self-start">
        <View className="flex-row items-center gap-2">
          <MaterialIcons
            name="chat-bubble-outline"
            size={18}
            className="text-primary"
          />
          <Text className="font-semibold text-label-md text-on-surface">
            {t('assistant.title')}
          </Text>
        </View>
        {!response ? (
          <View
            className="flex-row items-center gap-3"
            accessibilityLiveRegion="polite"
          >
            <ActivityIndicator />
            <Text className="font-sans text-body-md text-on-surface-variant">
              {t('assistant.loading')}
            </Text>
          </View>
        ) : (
          <>
            <Text
              selectable
              accessibilityLiveRegion="polite"
              className="font-sans text-body-md leading-6 text-on-surface"
            >
              {response.answer || t(`assistant.status.${response.status}`)}
            </Text>
            {response.actions.map((action) => (
              <ActionCard
                key={`${action.kind}:${action.id ?? ''}`}
                action={action}
                turnId={turn.id}
              />
            ))}
            {response.sources.length ? (
              <View className="border-t border-outline-variant pt-2">
                <Text className="font-semibold text-label-md text-on-surface">
                  {t('assistant.sources')}
                </Text>
                {response.sources.map((source) => (
                  <SourceLink
                    key={`${source.kind}:${source.id}`}
                    source={source}
                  />
                ))}
              </View>
            ) : null}
            {response.tools?.length ? (
              <Text
                selectable
                className="font-sans text-label-md text-on-surface-variant"
              >
                {t('assistant.tools', { names: response.tools.join(', ') })}
              </Text>
            ) : null}
            {failed ? (
              <View className="flex-row flex-wrap gap-2">
                {retry ? (
                  <Button
                    variant="outline"
                    label={t('common.retry')}
                    onPress={retry}
                  />
                ) : null}
                <Button
                  variant="outline"
                  label={t('support.help.title')}
                  onPress={() => router.push('/support/help')}
                />
              </View>
            ) : null}
          </>
        )}
      </View>
    </View>
  );
}

function Conversation({
  userId,
  eventId,
  orderId,
  contextTitle,
}: AssistantContext & { userId: string; contextTitle?: string }) {
  const router = useRouter();
  const { t, i18n } = useTranslation();
  const turns = useAssistantSession((state) =>
    state.userId === userId ? state.turns : emptyTurns,
  );
  const [draft, setDraft] = useState('');
  const [hasContext, setHasContext] = useState(!!(eventId || orderId));
  const list = useRef<FlatList<AssistantTurn>>(null);
  const busy = turns.length > 0 && !turns.at(-1)?.response;
  const suggestions = hasContext
    ? orderId
      ? ['orderStatus', 'orderPayment']
      : ['event', 'buy', 'policy']
    : ['discovery', 'payment', 'orders'];

  const submit = async (input: string, retry?: AssistantTurn) => {
    const message = input.trim();
    if (!message) return;
    const context = retry?.context ?? (hasContext ? { eventId, orderId } : {});
    const session = useAssistantSession.getState();
    const pending = session.begin(userId, message, context, retry?.id);
    if (!pending) return;
    Keyboard.dismiss();
    if (!retry) setDraft('');

    const history = pending.previous
      .flatMap(({ message: text, response }) =>
        response?.answer
          ? [
              {
                message: text,
                answer: response.answer,
                eventIds: response.actions
                  .flatMap(({ kind, id }) =>
                    (kind === 'event' || kind === 'checkout') && id ? [id] : [],
                  )
                  .slice(0, 3),
              },
            ]
          : [],
      )
      .slice(-3) satisfies NonNullable<AssistantChat['history']>;
    try {
      const response = await askAssistant({
        message,
        ...context,
        locale: i18n.language.startsWith('vi') ? 'vi' : 'en',
        history,
      });
      session.settle(userId, pending.turn.id, response);
    } catch {
      session.settle(userId, pending.turn.id, emptyReply);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-surface">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="w-full max-w-content flex-1 self-center"
      >
        <View className="min-h-16 flex-row items-center gap-3 border-b border-outline-variant px-container-padding py-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace('/')
            }
            className="h-11 w-11 items-center justify-center rounded-ctl border border-outline-variant active:bg-surface-container"
          >
            <MaterialIcons
              name="arrow-back"
              size={22}
              className="text-on-surface"
            />
          </Pressable>
          <Text
            accessibilityRole="header"
            className="min-w-0 flex-1 font-display text-display-sm text-on-surface"
          >
            {t('assistant.title')}
          </Text>
          {turns.length ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('assistant.newThread')}
              disabled={busy}
              accessibilityState={{ disabled: busy }}
              onPress={() => {
                useAssistantSession.getState().reset(userId);
                setDraft('');
              }}
              className="h-11 w-11 items-center justify-center rounded-ctl border border-outline-variant active:bg-surface-container disabled:opacity-50"
            >
              <MaterialIcons
                name="edit-note"
                size={23}
                className="text-on-surface"
              />
            </Pressable>
          ) : null}
        </View>
        {hasContext ? (
          <View className="min-h-14 flex-row items-center gap-3 border-b border-outline-variant bg-surface-container-lowest px-container-padding">
            <MaterialIcons
              name={orderId ? 'receipt-long' : 'event'}
              size={21}
              className="text-primary"
            />
            <View className="min-w-0 flex-1 py-2">
              <Text className="font-sans text-label-sm text-on-surface-variant">
                {t(
                  orderId ? 'assistant.orderContext' : 'assistant.eventContext',
                )}
              </Text>
              {contextTitle ? (
                <Text
                  numberOfLines={1}
                  className="font-semibold text-body-md text-on-surface"
                >
                  {contextTitle}
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('assistant.clearContext')}
              onPress={() => setHasContext(false)}
              className="h-11 w-11 items-center justify-center rounded-ctl active:bg-surface-container"
            >
              <MaterialIcons
                name="close"
                size={20}
                className="text-on-surface"
              />
            </Pressable>
          </View>
        ) : null}
        <FlatList
          ref={list}
          className="flex-1"
          contentContainerClassName="px-container-padding py-6"
          data={turns}
          keyExtractor={({ id }) => String(id)}
          renderItem={({ item, index }) => (
            <ChatTurn
              turn={item}
              retry={
                index === turns.length - 1
                  ? () => void submit(item.message, item)
                  : undefined
              }
            />
          )}
          onContentSizeChange={() =>
            list.current?.scrollToEnd({ animated: false })
          }
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <View className="gap-5">
              <View className="gap-2">
                <Text
                  accessibilityRole="header"
                  className="font-display text-display-md text-on-surface"
                >
                  {t('assistant.welcome')}
                </Text>
                <Text className="font-sans text-body-md leading-6 text-on-surface-variant">
                  {t(
                    hasContext
                      ? orderId
                        ? 'assistant.orderDescription'
                        : 'assistant.eventDescription'
                      : 'assistant.description',
                  )}
                </Text>
              </View>
              <View className="border-t border-outline-variant">
                {suggestions.map((key) => (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    onPress={() =>
                      void submit(t(`assistant.suggestions.${key}`))
                    }
                    className="min-h-touch-target-min flex-row items-center gap-3 border-b border-outline-variant py-3 active:opacity-75"
                  >
                    <Text className="min-w-0 flex-1 font-semibold text-body-md text-on-surface">
                      {t(`assistant.suggestions.${key}`)}
                    </Text>
                    <MaterialIcons
                      name="arrow-forward"
                      size={18}
                      className="text-primary"
                    />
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('assistant.send')}
              accessibilityState={{ disabled: busy || !draft.trim() }}
              disabled={busy || !draft.trim()}
              onPress={() => void submit(draft)}
              className="h-12 w-12 items-center justify-center rounded-ctl bg-primary active:opacity-80 disabled:opacity-50"
            >
              <MaterialIcons
                name="send"
                size={20}
                className="text-on-primary"
              />
            </Pressable>
          </View>
          <Text className="font-sans text-label-md text-on-surface-variant">
            {t('assistant.notice')}
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default function AssistantScreen() {
  const { eventId, orderId, contextTitle } = useLocalSearchParams<
    AssistantContext & { contextTitle?: string }
  >();
  const token = useAuthStore((state) => state.token);
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.isLoading);
  if (loading) return null;
  if (!token || !user) return <Redirect href="/auth/login" />;
  if (user.role !== 'ATTENDEE') return <Redirect href="/" />;
  return (
    <Conversation
      key={`${user.id}:${eventId ?? ''}:${orderId ?? ''}`}
      userId={user.id}
      eventId={eventId}
      orderId={orderId}
      contextTitle={contextTitle}
    />
  );
}
