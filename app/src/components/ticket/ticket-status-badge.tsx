import { StatusBadge, type StatusAppearance } from '@/components/ui/status-badge';
import type { MyTicket } from '@/lib/api/orders';

const APPEARANCE: Record<MyTicket['status'], StatusAppearance> = {
  ISSUED: { tone: 'success', icon: 'check-circle' },
  USED: { tone: 'neutral', icon: 'history' },
  VOID: { tone: 'neutral', icon: 'cancel' },
};

export function TicketStatusBadge({ status, label, quiet }: {
  status: MyTicket['status'];
  label: string;
  quiet?: boolean;
}) {
  return <StatusBadge {...APPEARANCE[status]} label={label} quiet={quiet} />;
}
