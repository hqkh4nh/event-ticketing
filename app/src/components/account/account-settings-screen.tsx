import { MaterialIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Link, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NotificationBell } from '@/components/notifications/notification-bell';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useAuthStore } from '@/stores/auth-store';
import { useLanguageStore } from '@/stores/language-store';
import { useThemeStore } from '@/stores/theme-store';

const LANGUAGES = ['vi', 'en'] as const;
const THEMES = ['system', 'light', 'dark'] as const;

type SettingsLink = {
  icon: keyof typeof MaterialIcons.glyphMap;
  label: string;
  description?: string;
  href: Href;
};

function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text accessibilityRole="header" className="font-display text-headline-md text-on-surface">{title}</Text>
      <View className="border-y border-outline-variant">{children}</View>
    </View>
  );
}

function SettingsLinks({ links }: { links: SettingsLink[] }) {
  return links.map(({ icon, label, description, href }, index) => (
    <Link key={label} href={href} asChild>
      <Pressable
        accessibilityLabel={label}
        accessibilityHint={description}
        className={`min-h-12 flex-row items-center gap-3 py-3 pl-2 pr-1 hover:bg-surface-container-low active:bg-surface-container ${index > 0 ? 'border-t border-outline-variant' : ''}`}
      >
        <MaterialIcons name={icon} size={20} className="text-on-surface-variant" />
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className="font-semibold text-body-md text-on-surface">{label}</Text>
          {description ? <Text className="font-sans text-label-md text-on-surface-variant">{description}</Text> : null}
        </View>
        <MaterialIcons name="chevron-right" size={20} className="text-on-surface-variant" />
      </Pressable>
    </Link>
  ));
}

function Preference<T extends string>({ label, values, value, onChange, getLabel }: {
  label: string;
  values: readonly T[];
  value: T;
  onChange: (value: T) => void;
  getLabel: (value: T) => string;
}) {
  return (
    <View className="gap-1 py-2.5">
      <Text className="font-medium text-body-md text-on-surface">{label}</Text>
      <View role="group" accessibilityLabel={label} className="flex-row gap-1 rounded-ctl bg-surface-container p-1">
        {values.map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            aria-pressed={option === value}
            onPress={() => onChange(option)}
            className={`min-h-11 min-w-0 flex-1 items-center justify-center rounded-ctl border px-1 py-1 hover:bg-surface-container-high active:opacity-75 ${option === value ? 'border-outline-variant bg-surface-container-lowest' : 'border-transparent'}`}
          >
            <Text className={`text-center font-semibold text-label-md ${option === value ? 'text-primary' : 'text-on-surface-variant'}`}>
              {getLabel(option)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function AccountSettingsScreen({ variant = 'attendee', title: screenTitle }: {
  variant?: 'attendee' | 'organizer' | 'admin';
  title?: string;
}) {
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const language = useLanguageStore((state) => state.language);
  const setLanguage = useLanguageStore((state) => state.setLanguage);
  const theme = useThemeStore((state) => state.preference);
  const setTheme = useThemeStore((state) => state.setPreference);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const isAdmin = variant === 'admin';
  const prefix = variant === 'organizer' ? 'organizer.account' : 'profile';
  const title = screenTitle ?? t(isAdmin ? 'admin.profile.title' : `${prefix}.title`);
  const role = t(isAdmin ? 'admin.role' : `${prefix}.role`);
  const initials = user?.fullName?.trim().split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase() || '?';

  const links: SettingsLink[] = [
    { icon: 'person-outline', label: t(`${prefix}.editProfile`), description: t(`${prefix}.editProfileDescription`), href: '/account/profile' },
  ];
  if (variant === 'attendee') {
    links.push({ icon: 'account-balance', label: t('profile.payment'), description: t('profile.paymentDescription'), href: '/account/payment' });
  }
  if (variant === 'organizer') {
    links.push({ icon: 'account-balance-wallet', label: t('organizer.account.withdrawals'), description: t('organizer.account.withdrawalsDescription'), href: '/organizer/withdrawals' });
  }
  links.push({ icon: 'security', label: t(`${prefix}.security`), description: t(`${prefix}.securityDescription`), href: '/account/security' });

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-surface">
      <ScrollView className="w-full flex-1" contentContainerClassName="w-full max-w-5xl self-center gap-7 px-container-padding pb-8 pt-6 lg:gap-9 lg:pt-9">
        <View className="flex-row items-center justify-between gap-3">
          <Text accessibilityRole="header" className="min-w-0 flex-1 font-display text-display-sm text-on-surface lg:text-display-lg">{title}</Text>
          <NotificationBell />
        </View>

        <View className="flex-row items-center gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-4 lg:p-5">
          <View className="h-14 w-14 items-center justify-center overflow-hidden rounded-full bg-primary-container lg:h-16 lg:w-16">
            {user?.avatarUrl ? (
              <Image source={user.avatarUrl} recyclingKey={user.avatarUrl} contentFit="cover" style={{ width: '100%', height: '100%' }} />
            ) : (
              <Text className="font-display text-headline-md text-on-primary-container">{initials}</Text>
            )}
          </View>
          <View className="min-w-0 flex-1 gap-0.5">
            <Text className="break-words font-display text-headline-md text-on-surface">{user?.fullName}</Text>
            <Text className="break-words font-sans text-label-md text-on-surface-variant">{user?.email}</Text>
            <Text className="mt-1 font-semibold text-label-sm text-primary">{role}</Text>
          </View>
        </View>

        <View className="gap-7 lg:flex-row lg:items-start lg:gap-10">
          <View className="min-w-0 gap-7 lg:flex-[1.25]">
            <SettingsSection title={t(`${prefix}.accountSection`)}><SettingsLinks links={links} /></SettingsSection>
            <SettingsSection title={t(`${prefix}.supportSection`)}>
              <SettingsLinks links={[
                { icon: 'help-outline', label: t(`${prefix}.helpCenter`), href: '/support/help' },
                { icon: 'description', label: t(`${prefix}.terms`), href: '/support/terms' },
                { icon: 'privacy-tip', label: t(`${prefix}.privacy`), href: '/support/privacy' },
              ]} />
            </SettingsSection>
          </View>

          <View className="min-w-0 gap-5 lg:flex-1">
            <SettingsSection title={t(`${prefix}.preferences`)}>
              <Preference label={t(`${prefix}.language`)} value={language} values={LANGUAGES} onChange={(value) => void setLanguage(value)} getLabel={(value) => t(`${prefix}.languages.${value}`)} />
              <Preference label={t(`${prefix}.theme`)} value={theme} values={THEMES} onChange={(value) => void setTheme(value)} getLabel={(value) => t(`${prefix}.themes.${value}`)} />
            </SettingsSection>
            <View className="items-start gap-3">
              <Button icon="logout" variant="outline" label={t('profile.signOut')} onPress={() => setConfirmOpen(true)} />
              {!isAdmin ? <Text className="font-sans text-label-sm text-on-surface-variant">{t(`${prefix}.version`, { version: '1.0.0' })}</Text> : null}
            </View>
          </View>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={confirmOpen}
        icon="logout"
        title={t('profile.signOutConfirmTitle')}
        description={t('profile.signOutConfirmDescription')}
        cancelLabel={t('common.cancel')}
        confirmLabel={t('profile.signOut')}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          void signOut();
        }}
      />
    </SafeAreaView>
  );
}
