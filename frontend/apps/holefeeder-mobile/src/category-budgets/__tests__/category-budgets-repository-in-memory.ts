import { type AsyncResult, type DateInterval, Result } from '@holefeeder/shared/core';
import { CategoryAmounts } from '../core/category-amounts';
import { CategoryBudgetsRepository } from '../core/category-budgets-repository';

export type CategoryBudgetsRepositoryInMemory = CategoryBudgetsRepository & {
  add: (...items: CategoryAmounts[]) => void;
  isLoading: () => void;
  isFailing: (errors: string[]) => void;
  watchedPeriods: () => DateInterval[];
};

export const CategoryBudgetsRepositoryInMemory = (): CategoryBudgetsRepositoryInMemory => {
  const itemsInMemory: CategoryAmounts[] = [];
  const periodsInMemory: DateInterval[] = [];
  let loadingInMemory = false;
  let errorsInMemory: string[] = [];

  const watchBudgetedCategories = (onDataChange: (result: AsyncResult<CategoryAmounts[]>) => void, period: DateInterval) => {
    periodsInMemory.push(period);
    if (loadingInMemory) {
      onDataChange(Result.loading());
    } else if (errorsInMemory.length > 0) {
      onDataChange(Result.failure(errorsInMemory));
    } else {
      onDataChange(Result.success(itemsInMemory));
    }
    return () => {};
  };

  return {
    watchBudgetedCategories: watchBudgetedCategories,
    add: (...items) => itemsInMemory.push(...items),
    isLoading: () => (loadingInMemory = true),
    isFailing: (errors) => (errorsInMemory = errors),
    watchedPeriods: () => periodsInMemory,
  };
};
