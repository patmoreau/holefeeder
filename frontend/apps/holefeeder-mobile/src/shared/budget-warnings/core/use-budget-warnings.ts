import { useContext } from 'react';
import { BudgetWarningsContext } from '@/shared/budget-warnings/presentation/BudgetWarningsProvider';
import { NotificationSwitch } from '@/shared/notification-switch/core/notification-switch';

export function useBudgetWarnings(): NotificationSwitch {
  const state = useContext(BudgetWarningsContext);
  if (!state) {
    throw new Error('useBudgetWarnings must be used within a BudgetWarningsProvider');
  }
  return state;
}
