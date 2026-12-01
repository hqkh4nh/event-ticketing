import { StatusBadge, type StatusAppearance } from '@/components/ui/status-badge';
import type { WithdrawalStatus } from '@/lib/api/withdrawals';

const APPEARANCE: Record<WithdrawalStatus, StatusAppearance> = {
  PENDING: { tone: 'neutral', icon: 'schedule' },
  APPROVED: { tone: 'success', icon: 'verified' },
  PAID: { tone: 'success', icon: 'payments' },
  REJECTED: { tone: 'danger', icon: 'block' },
  CANCELLED: { tone: 'neutral', icon: 'cancel' },
};

export function WithdrawalStatusBadge({ status, label }: { status: WithdrawalStatus; label: string }) {
  return <StatusBadge {...APPEARANCE[status]} label={label} />;
}
