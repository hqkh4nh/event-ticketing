import { MaterialIcons } from '@expo/vector-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  EventForm,
  type EventCoverChange,
} from '@/components/organizer/event-form';
import {
  createEvent,
  updateEvent,
  type CreateEventBody,
} from '@/lib/api/events-organizer';
import { toUserMessage } from '@/lib/api/error-message';
import { uploadImage } from '@/lib/api/uploads';

export default function NewEventScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdEventId, setCreatedEventId] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: async ({
      body,
      coverChange,
    }: {
      body: CreateEventBody;
      coverChange: EventCoverChange;
    }) => {
      const event = createdEventId
        ? await updateEvent(createdEventId, body)
        : await createEvent(body);
      if (!createdEventId) setCreatedEventId(event.id);
      if (coverChange.asset) {
        await uploadImage(coverChange.asset, 'EVENT_COVER', event.id);
      }
      return event;
    },
    onSuccess: (event) => {
      void queryClient.invalidateQueries({ queryKey: ['organizer', 'events'] });
      router.replace({
        pathname: '/organizer/events/[id]',
        params: { id: event.id },
      });
    },
    onError: (err) => setServerError(toUserMessage(err, t)),
  });

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          contentContainerClassName="px-container-padding py-4"
          keyboardShouldPersistTaps="handled"
        >
          <View className="w-full max-w-wide self-center gap-6">
            <View className="flex-row items-center gap-2">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.back')}
                onPress={() => router.back()}
                className="h-12 w-12 items-center justify-center rounded-ctl active:bg-surface-container"
              >
                <MaterialIcons
                  name="arrow-back"
                  size={24}
                  className="text-on-surface"
                />
              </Pressable>
              <Text accessibilityRole="header" className="font-bold text-display-sm text-on-surface">
                {t('organizer.form.createTitle')}
              </Text>
            </View>

            <EventForm
              submitLabel={t('organizer.form.createAction')}
              submitting={mutation.isPending}
              serverError={serverError}
              onSubmit={(body, coverChange) => {
                setServerError(null);
                mutation.mutate({ body, coverChange });
              }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
