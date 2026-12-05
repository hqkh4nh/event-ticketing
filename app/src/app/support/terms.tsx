import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import {
  LegalDocumentScreen,
  type LegalSection,
} from '@/components/support/legal-document-screen';
import support from '@/i18n/locales/support-en.json';

const sectionIds = Object.keys(support.terms.sections);

export default function TermsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const focused = typeof section === 'string' && sectionIds.includes(section) ? section : undefined;
  const sections: LegalSection[] = (focused ? [focused] : sectionIds).map((id) => ({
    id,
    title: t(`support.terms.sections.${id}.title`),
    body: t(`support.terms.sections.${id}.body`),
  }));

  return (
    <LegalDocumentScreen
      icon="gavel"
      title={t('support.terms.title')}
      description={t('support.terms.description')}
      updatedAt={t('support.common.updatedAt')}
      notice={t('support.terms.notice')}
      sections={sections}
      onViewAll={focused ? () => router.setParams({ section: '' }) : undefined}
    />
  );
}
