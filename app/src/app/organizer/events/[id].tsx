import { useLocalSearchParams } from 'expo-router';

import { OrganizerEventDetail } from '@/components/organizer/organizer-event-detail';

export default function EditEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <OrganizerEventDetail key={id} id={id} />;
}
