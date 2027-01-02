import { type AsyncResult, type DateOnly, Result } from '@holefeeder/shared/core';
import { CategoryDayTotal } from '@/statistics/core/category-day-total';
import { CategoryIncome } from '@/statistics/core/category-income';
import { CategorySpending } from '@/statistics/core/category-spending';
import { CategoryTagSpending } from '@/statistics/core/category-tag-spending';
import { InsightsRepository } from '@/statistics/core/insights-repository';
import { TagIncome } from '@/statistics/core/tag-income';
import { TagSpending } from '@/statistics/core/tag-spending';

export type InsightsRepositoryInMemory = InsightsRepository & {
  addCategoryDayTotals: (...items: CategoryDayTotal[]) => void;
  addCategorySpending: (...items: CategorySpending[]) => void;
  addCategoryIncome: (...items: CategoryIncome[]) => void;
  addTagSpending: (...items: TagSpending[]) => void;
  addTagIncome: (...items: TagIncome[]) => void;
  addCategoryTagSpending: (...items: CategoryTagSpending[]) => void;
  isLoading: () => void;
  isFailing: (errors: string[]) => void;
  watchedDates: () => DateOnly[];
};

export const InsightsRepositoryInMemory = (): InsightsRepositoryInMemory => {
  const categoryDayTotalsInMemory: CategoryDayTotal[] = [];
  const categorySpendingInMemory: CategorySpending[] = [];
  const categoryIncomeInMemory: CategoryIncome[] = [];
  const tagSpendingInMemory: TagSpending[] = [];
  const tagIncomeInMemory: TagIncome[] = [];
  const categoryTagSpendingInMemory: CategoryTagSpending[] = [];
  let loadingInMemory = false;
  let errorsInMemory: string[] = [];
  const watchedDatesInMemory: DateOnly[] = [];

  const emit = <T>(items: T[], onDataChange: (result: AsyncResult<T[]>) => void) => {
    if (loadingInMemory) {
      onDataChange(Result.loading());
    } else if (errorsInMemory.length > 0) {
      onDataChange(Result.failure(errorsInMemory));
    } else {
      onDataChange(Result.success(items));
    }
    return () => {};
  };

  return {
    watchCategorySpending: (onDataChange, effectiveDate) => {
      watchedDatesInMemory.push(effectiveDate);
      return emit(categorySpendingInMemory, onDataChange);
    },
    watchCategoryDayTotals: (onDataChange) => emit(categoryDayTotalsInMemory, onDataChange),
    watchCategoryIncome: (onDataChange) => emit(categoryIncomeInMemory, onDataChange),
    watchTagSpending: (onDataChange) => emit(tagSpendingInMemory, onDataChange),
    watchTagIncome: (onDataChange) => emit(tagIncomeInMemory, onDataChange),
    watchCategoryTagSpending: (onDataChange) => emit(categoryTagSpendingInMemory, onDataChange),
    addCategoryDayTotals: (...items) => categoryDayTotalsInMemory.push(...items),
    addCategorySpending: (...items) => categorySpendingInMemory.push(...items),
    addCategoryIncome: (...items) => categoryIncomeInMemory.push(...items),
    addTagSpending: (...items) => tagSpendingInMemory.push(...items),
    addTagIncome: (...items) => tagIncomeInMemory.push(...items),
    addCategoryTagSpending: (...items) => categoryTagSpendingInMemory.push(...items),
    isLoading: () => (loadingInMemory = true),
    isFailing: (errors) => (errorsInMemory = errors),
    watchedDates: () => watchedDatesInMemory,
  };
};
