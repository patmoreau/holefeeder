import { DateOnly, Result } from '@holefeeder/shared/core';
import {
  SentBudgetWarning,
  SentBudgetWarningsErrors,
  SentBudgetWarningsRepository,
} from '../core/warn-about-budgets/sent-budget-warnings-repository';

export type SentBudgetWarningsRepositoryInMemory = SentBudgetWarningsRepository & { isFailing: () => void };

export const SentBudgetWarningsRepositoryInMemory = (): SentBudgetWarningsRepositoryInMemory => {
  const sentByPeriod = new Map<DateOnly, SentBudgetWarning[]>();
  let failing = false;

  return {
    find: (periodStart: DateOnly) =>
      failing ? Result.failure([SentBudgetWarningsErrors.unreadable]) : Result.success(sentByPeriod.get(periodStart) ?? []),
    save: (periodStart: DateOnly, sent: SentBudgetWarning[]) => {
      sentByPeriod.set(periodStart, sent);
      return Result.success();
    },
    isFailing: () => (failing = true),
  };
};
