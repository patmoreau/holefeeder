import { DateOnly, Id, Result } from '@holefeeder/shared/core';
import { BudgetWarningLevel } from './budget-warning';

export const SentBudgetWarningsErrors = {
  unreadable: 'sent-budget-warnings-unreadable',
  notSaved: 'sent-budget-warnings-not-saved',
};

export type SentBudgetWarning = { categoryId: Id; level: BudgetWarningLevel };

export type SentBudgetWarningsRepository = {
  find: (periodStart: DateOnly) => Result<SentBudgetWarning[]>;
  save: (periodStart: DateOnly, sent: SentBudgetWarning[]) => Result<void>;
};
