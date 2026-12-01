import { useState } from 'react';
import type { ImagePickerAsset } from 'expo-image-picker';
import { useTranslation } from 'react-i18next';
import { Platform, Pressable, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';

import { Button } from '@/components/ui/button';
import { ImagePickerField } from '@/components/ui/image-picker-field';
import { TextField } from '@/components/ui/text-field';
import type { CreateEventBody } from '@/lib/api/events-organizer';

import { DateTimeField, nextWholeHour } from './date-time-field';

const CATEGORIES: CreateEventBody['category'][] = [
  'MUSIC',
  'TECH',
  'ART',
  'SPORT',
  'WORKSHOP',
];

export type EventFormValues = {
  title: string;
  description: string;
  venue: string;
  city: string;
  category: CreateEventBody['category'];
  startAt: Date;
  endAt: Date;
  coverImageUrl: string;
};

const ONE_HOUR_MS = 60 * 60 * 1000;

function createEmptyValues(): EventFormValues {
  const startAt = nextWholeHour();

  return {
    title: '',
    description: '',
    venue: '',
    city: '',
    category: 'MUSIC',
    startAt,
    endAt: new Date(startAt.getTime() + ONE_HOUR_MS),
    coverImageUrl: '',
  };
}

type Props = {
  allowSidebar?: boolean;
  initial?: Partial<EventFormValues>;
  submitLabel: string;
  submitting: boolean;
  serverError?: string | null;
  onSubmit: (body: CreateEventBody, coverChange: EventCoverChange) => void;
};

export type EventCoverChange = {
  asset?: ImagePickerAsset;
  removeExisting: boolean;
};

/** Shared create/edit form. Owns its field state and client-side validation. */
export function EventForm({
  allowSidebar = true,
  initial,
  submitLabel,
  submitting,
  serverError,
  onSubmit,
}: Props) {
  const { t } = useTranslation();
  const { width } = useWindowDimensions();
  const hasSidebar = allowSidebar && width >= 1024;
  const sticky = hasSidebar && Platform.OS === 'web' ? ({ position: 'sticky', top: 16 } as unknown as ViewStyle) : undefined;
  const [values, setValues] = useState<EventFormValues>(() => ({
    ...createEmptyValues(),
    ...initial,
  }));
  const [coverAsset, setCoverAsset] = useState<ImagePickerAsset>();
  const [removeExistingCover, setRemoveExistingCover] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof EventFormValues, string>>>(
    {},
  );

  function set<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function setStartAt(startAt: Date) {
    setValues((prev) => ({
      ...prev,
      startAt,
      endAt:
        prev.endAt.getTime() > startAt.getTime()
          ? prev.endAt
          : new Date(startAt.getTime() + ONE_HOUR_MS),
    }));
  }

  function submit() {
    const next: typeof errors = {};
    if (!values.title.trim()) next.title = t('organizer.error.titleRequired');
    if (!values.description.trim())
      next.description = t('organizer.error.descriptionRequired');
    if (!values.venue.trim()) next.venue = t('organizer.error.venueRequired');
    if (!values.city.trim()) next.city = t('organizer.error.cityRequired');

    const startValid = !Number.isNaN(values.startAt.getTime());
    const endValid = !Number.isNaN(values.endAt.getTime());
    if (!startValid) next.startAt = t('organizer.error.startInvalid');
    if (!endValid) next.endAt = t('organizer.error.endInvalid');
    if (startValid && endValid && values.startAt.getTime() >= values.endAt.getTime())
      next.endAt = t('organizer.error.endBeforeStart');

    setErrors(next);
    if (Object.keys(next).length > 0 || !startValid || !endValid) return;

    onSubmit(
      {
        title: values.title.trim(),
        description: values.description.trim(),
        venue: values.venue.trim(),
        city: values.city.trim(),
        category: values.category,
        startAt: values.startAt.toISOString(),
        endAt: values.endAt.toISOString(),
      },
      {
        asset: coverAsset,
        removeExisting: removeExistingCover,
      },
    );
  }

  function removeCover() {
    if (coverAsset) {
      setCoverAsset(undefined);
      return;
    }

    if (values.coverImageUrl) setRemoveExistingCover(true);
  }

  return (
    <View className={hasSidebar ? "flex-row items-start gap-8" : "gap-6"}>
      <View className={hasSidebar ? "min-w-0 flex-1 gap-6" : "gap-6"}>
        <View className="gap-4 border-b border-outline-variant pb-6">
          <Text accessibilityRole="header" className="font-semibold text-headline-md text-on-surface">
            {t('organizer.form.contentSection')}
          </Text>
          <TextField
            label={t('organizer.form.title')}
            placeholder={t('organizer.form.titlePlaceholder')}
            value={values.title}
            onChangeText={(v) => set('title', v)}
            error={errors.title}
          />
          <TextField
            label={t('organizer.form.description')}
            placeholder={t('organizer.form.descriptionPlaceholder')}
            value={values.description}
            onChangeText={(v) => set('description', v)}
            error={errors.description}
            multiline
          />
          <View className="gap-2">
            <Text className="font-medium text-label-md text-on-surface-variant">
              {t('organizer.form.category')}
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {CATEGORIES.map((value) => {
                const selected = values.category === value;
                return (
                  <Pressable
                    key={value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => set('category', value)}
                    className={[
                      'min-h-touch-target-min justify-center rounded-ctl border px-4 py-2',
                      selected
                        ? 'border-primary bg-control-selected-bg'
                        : 'border-outline',
                    ].join(' ')}
                  >
                    <Text
                      className={[
                        'font-medium text-label-md',
                        selected
                          ? 'text-on-primary-container'
                          : 'text-on-surface-variant',
                      ].join(' ')}
                    >
                      {t(`event.category.${value}`)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>

        <View className="gap-4 border-b border-outline-variant pb-6">
          <Text accessibilityRole="header" className="font-semibold text-headline-md text-on-surface">
            {t('organizer.form.scheduleSection')}
          </Text>
          <View className="gap-3 md:flex-row md:items-start">
            <View className="min-w-0 md:flex-1">
              <DateTimeField
                label={t('organizer.form.startAt')}
                helper={t('organizer.form.dateHint')}
                value={values.startAt}
                onChange={setStartAt}
                error={errors.startAt}
                disabled={submitting}
              />
            </View>
            <View className="min-w-0 md:flex-1">
              <DateTimeField
                label={t('organizer.form.endAt')}
                helper={t('organizer.form.dateHint')}
                value={values.endAt}
                onChange={(v) => set('endAt', v)}
                error={errors.endAt}
                disabled={submitting}
              />
            </View>
          </View>
        </View>

        <View className="gap-4 border-b border-outline-variant pb-6">
          <Text accessibilityRole="header" className="font-semibold text-headline-md text-on-surface">
            {t('organizer.form.locationSection')}
          </Text>
          <View className="gap-3 md:flex-row">
            <View className="min-w-0 md:flex-1">
              <TextField
                label={t('organizer.form.venue')}
                placeholder={t('organizer.form.venuePlaceholder')}
                value={values.venue}
                onChangeText={(v) => set('venue', v)}
                error={errors.venue}
              />
            </View>
            <View className="min-w-0 md:flex-1">
              <TextField
                label={t('organizer.form.city')}
                placeholder={t('organizer.form.cityPlaceholder')}
                value={values.city}
                onChangeText={(v) => set('city', v)}
                error={errors.city}
              />
            </View>
          </View>
        </View>

      </View>
      <View style={sticky} className={hasSidebar ? "w-80 gap-4 rounded-lg border border-outline-variant bg-surface-container-lowest p-4" : "gap-4"}>
        <View className="gap-2">
          <Text className="font-medium text-label-md text-on-surface-variant">
            {t('organizer.form.coverImage')}
          </Text>
          <ImagePickerField
            variant="cover"
            uri={
              coverAsset?.uri ??
              (removeExistingCover ? undefined : values.coverImageUrl)
            }
            disabled={submitting}
            onPick={(asset) => {
              setCoverAsset(asset);
              setRemoveExistingCover(false);
            }}
            onRemove={
              coverAsset || (!removeExistingCover && values.coverImageUrl)
                ? removeCover
                : undefined
            }
          />
          <Text className="font-sans text-label-sm text-on-surface-variant">
            {t('organizer.form.coverImageHint')}
          </Text>
        </View>

        {serverError ? (
          <View className="rounded-md bg-status-danger-bg px-4 py-3">
            <Text className="font-sans text-label-md text-status-danger-fg">
              {serverError}
            </Text>
          </View>
        ) : null}

        <Button label={submitLabel} loading={submitting} onPress={submit} />
      </View>
    </View>
  );
}
