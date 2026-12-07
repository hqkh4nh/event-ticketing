import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';

import { AuthFrame } from '@/components/brand/auth-frame';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { register } from '@/lib/api/auth';
import { toFieldErrors, toUserMessage } from '@/lib/api/error-message';
import { useAuthStore } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';

type SignupRole = 'ATTENDEE' | 'ORGANIZER';

export default function RegisterScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const signIn = useAuthStore((s) => s.signIn);
  const language = useLanguageStore((s) => s.language);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<SignupRole>('ATTENDEE');
  const [errors, setErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function validate() {
    const next: typeof errors = {};
    if (!fullName.trim()) next.fullName = t('auth.error.fullNameRequired');
    if (!email.trim()) next.email = t('auth.error.emailRequired');
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = t('auth.error.emailInvalid');
    if (!password) next.password = t('auth.error.passwordRequired');
    else if (password.length < 8) next.password = t('auth.error.passwordShort');
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit() {
    setFormError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await register({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        role,
        locale: language,
      });
      await signIn(res.accessToken, res.user);
      router.replace('/');
    } catch (err) {
      setFormError(toUserMessage(err, t));
      setErrors((prev) => ({ ...prev, ...toFieldErrors(err, t) }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthFrame>
      <View className="gap-5 border-b border-outline-variant pb-5">
        <View className="gap-1">
          <Text accessibilityRole="header" className="font-display text-display-lg text-on-surface">
            {t('auth.register.title')}
          </Text>
          <Text className="font-sans text-body-md text-on-surface-variant">
            {t('auth.register.subtitle')}
          </Text>
        </View>
      </View>

      <View className="gap-4">
        <TextField
          label={t('auth.field.fullName')}
          placeholder={t('auth.field.fullNamePlaceholder')}
          value={fullName}
          onChangeText={setFullName}
          error={errors.fullName}
          autoComplete="name"
          textContentType="name"
        />

        <TextField
          label={t('auth.field.email')}
          placeholder={t('auth.field.emailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />

        <TextField
          label={t('auth.field.password')}
          placeholder={t('auth.field.passwordPlaceholder')}
          value={password}
          onChangeText={setPassword}
          error={errors.password}
          secureTextEntry
          autoComplete="new-password"
          textContentType="newPassword"
        />

        {/* Only ATTENDEE and ORGANIZER are offered. SCANNER is assigned
            by an organizer, and ADMIN comes from the seed script. */}
        <View className="gap-2">
          <Text className="font-medium text-label-md text-on-surface-variant">
            {t('auth.register.roleLabel')}
          </Text>
          <View className="flex-row gap-3">
            {(
              [
                ['ATTENDEE', t('auth.register.roleAttendee')],
                ['ORGANIZER', t('auth.register.roleOrganizer')],
              ] as const
            ).map(([value, label]) => {
              const selected = role === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => setRole(value)}
                  className={[
                    'h-touch-target-min flex-1 items-center justify-center rounded-md border',
                    selected
                      ? 'border-primary bg-control-selected-bg'
                      : 'border-outline',
                  ].join(' ')}
                >
                  <Text
                    className={[
                      'font-medium text-label-md',
                      selected ? 'text-on-primary-container' : 'text-on-surface-variant',
                    ].join(' ')}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* AC-17: explain the approval step, so the approval wait is not a
              surprise the first time an action is blocked. */}
          {role === 'ORGANIZER' ? (
            <View className="rounded-md bg-status-info-bg px-4 py-3">
              <Text className="font-sans text-label-md text-status-info-fg">
                {t('auth.register.organizerNotice')}
              </Text>
            </View>
          ) : null}
        </View>

        {formError ? (
          <View accessibilityLiveRegion="polite" className="rounded-md bg-status-danger-bg px-4 py-3">
            <Text className="font-sans text-label-md text-status-danger-fg">
              {formError}
            </Text>
          </View>
        ) : null}

        <Button label={t('auth.register.submit')} loading={loading} onPress={onSubmit} />
      </View>

      <View className="flex-row justify-center gap-1">
        <Text className="font-sans text-body-md text-on-surface-variant">
          {t('auth.register.hasAccount')}
        </Text>
        <Link href="/auth/login" asChild>
          <Text className="font-semibold text-body-md text-primary">
            {t('auth.register.goLogin')}
          </Text>
        </Link>
      </View>
    </AuthFrame>
  );
}
