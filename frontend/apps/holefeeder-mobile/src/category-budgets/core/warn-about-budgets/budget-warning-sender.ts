import { Result } from '@holefeeder/shared/core';
import { BudgetWarning } from './budget-warning';

export const BudgetWarningSenderErrors = {
  sendFailed: 'send-budget-warning-failed',
};

export type BudgetWarningSender = {
  send: (warning: BudgetWarning) => Promise<Result<void>>;
};
