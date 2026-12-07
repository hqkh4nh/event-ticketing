import { useTranslation } from 'react-i18next';

import { AccountSettingsScreen } from '@/components/account/account-settings-screen';

export default function AdminMoreScreen() {
  const { t } = useTranslation();

  return <AccountSettingsScreen variant="admin" title={t('admin.tabs.more')} />;
}
