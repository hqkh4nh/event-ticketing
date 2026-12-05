import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import {
  LegalDocumentScreen,
  type LegalSection,
} from '@/components/support/legal-document-screen';
import support from '@/i18n/locales/support-en.json';

const sectionIds = Object.keys(support.privacy.sections);

export default function PrivacyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const focused = typeof section === 'string' && sectionIds.includes(section) ? section : undefined;
  const sections: LegalSection[] = (focused ? [focused] : sectionIds).map((id) => ({
    id,
    title: t(`support.privacy.sections.${id}.title`),
    body: t(`support.privacy.sections.${id}.body`),
  }));

  return (
    <LegalDocumentScreen
      icon="privacy-tip"
      title={t('support.privacy.title')}
      description={t('support.privacy.description')}
      updatedAt={t('support.common.updatedAt')}
      notice={t('support.privacy.notice')}
      sections={sections}
      onViewAll={focused ? () => router.setParams({ section: '' }) : undefined}
    />
  );
}
