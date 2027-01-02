import { useContext } from 'react';
import { BillsDueBadgeContext } from '@/shared/bills-due-badge/presentation/BillsDueBadgeProvider';
import { NotificationSwitch } from '@/shared/notification-switch/core/notification-switch';

export function useBillsDueBadge(): NotificationSwitch {
  const state = useContext(BillsDueBadgeContext);
  if (!state) {
    throw new Error('useBillsDueBadge must be used within a BillsDueBadgeProvider');
  }
  return state;
}
