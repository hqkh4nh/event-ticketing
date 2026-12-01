import { useLocalSearchParams } from 'expo-router';

import { AdminEventDetail } from '@/components/admin/admin-event-detail';

export default function AdminEventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AdminEventDetail key={id} id={id} />;
}
