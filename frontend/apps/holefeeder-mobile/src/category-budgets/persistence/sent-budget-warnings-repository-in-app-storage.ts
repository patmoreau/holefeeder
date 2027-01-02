import { DateOnly, Logger, Result } from '@holefeeder/shared/core';
import {
  SentBudgetWarning,
  SentBudgetWarningsErrors,
  SentBudgetWarningsRepository,
} from '@/category-budgets/core/warn-about-budgets/sent-budget-warnings-repository';
import { AppStorage } from '@/shared/persistence/app-storage';

type SentBudgetWarningsRow = { periodStart: string; sent: SentBudgetWarning[] };

const logger = Logger.create('SentBudgetWarningsRepositoryInAppStorage');

const parse = (stored: string | undefined): Partial<SentBudgetWarningsRow> | null => {
  try {
    return JSON.parse(stored ?? 'null');
  } catch {
    return null;
  }
};

const attempt = <T>(error: string, action: () => T): Result<T> => {
  try {
    return Result.success(action());
  } catch (caught) {
    if (caught instanceof Error) logger.error(`${error}: `, caught.message);
    return Result.failure([error]);
  }
};

export const SentBudgetWarningsRepositoryInAppStorage = (storage: AppStorage, userId: string): SentBudgetWarningsRepository => {
  const key = `sent_budget_warnings_${userId}`;

  const find = (periodStart: DateOnly): Result<SentBudgetWarning[]> =>
    attempt(SentBudgetWarningsErrors.unreadable, () => {
      const row = parse(storage.getString(key));
      return row?.periodStart === periodStart && Array.isArray(row.sent) ? row.sent : [];
    });

  const save = (periodStart: DateOnly, sent: SentBudgetWarning[]): Result<void> =>
    attempt(SentBudgetWarningsErrors.notSaved, () => storage.setString(key, JSON.stringify({ periodStart, sent })));

  return { find: find, save: save };
};
