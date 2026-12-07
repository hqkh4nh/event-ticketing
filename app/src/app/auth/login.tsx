import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { AuthFrame } from '@/components/brand/auth-frame';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { login, updateMe } from '@/lib/api/auth';
import { toFieldErrors, toUserMessage } from '@/lib/api/error-message';
import { useAuthStore } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';

export default function LoginScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const signIn = useAuthStore((s) => s.signIn);
  const language = useLanguageStore((s) => s.language);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function validate() {
    const next: typeof errors = {};
    if (!email.trim()) next.email = t('auth.error.emailRequired');
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = t('auth.error.emailInvalid');
    if (!password) next.password = t('auth.error.passwordRequired');
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit() {
    setFormError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await login({ email: email.trim(), password });
      await signIn(res.accessToken, res.user);
      // The device wins on language, so sign-in pushes it over the stored value.
      // Best effort: a failure here only affects the next email's language.
      if (res.user.locale !== language) {
        void updateMe({ locale: language }).catch(() => undefined);
      }
      router.replace('/');
    } catch (err) {
      setFormError(toUserMessage(err, t));
      // A VALIDATION_FAILED here means a rule the client check missed.
      // Surface it on the field rather than only in the banner.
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
            {t('auth.login.title')}
          </Text>
          <Text className="font-sans text-body-md text-on-surface-variant">
            {t('auth.login.subtitle')}
          </Text>
        </View>
      </View>

      <View className="gap-4">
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
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={onSubmit}
          returnKeyType="go"
        />

        {formError ? (
          <View accessibilityLiveRegion="polite" className="rounded-md bg-status-danger-bg px-4 py-3">
            <Text className="font-sans text-label-md text-status-danger-fg">
              {formError}
            </Text>
          </View>
        ) : null}

        <Button label={t('auth.login.submit')} loading={loading} onPress={onSubmit} />
      </View>

      <View className="flex-row justify-center gap-1">
        <Text className="font-sans text-body-md text-on-surface-variant">
          {t('auth.login.noAccount')}
        </Text>
        <Link href="/auth/register" asChild>
          <Text className="font-semibold text-body-md text-primary hover:underline">
            {t('auth.login.goRegister')}
          </Text>
        </Link>
      </View>

      <View className="flex-row justify-center">
        <Link href="/auth/staff-connect" asChild>
          <Text className="font-semibold text-body-md text-primary hover:underline">
            {t('auth.login.goStaffConnect')}
          </Text>
        </Link>
      </View>
    </AuthFrame>
  );
}
