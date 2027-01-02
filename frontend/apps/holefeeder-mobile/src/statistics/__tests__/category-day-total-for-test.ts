import { Money } from '@holefeeder/shared/core';
import { aCategoryType, anAmount, anId, aPastDate } from '@holefeeder/shared/testkit';
import { CategoryDayTotal } from '@/statistics/core/category-day-total';

const defaultCategoryDayTotal = (): CategoryDayTotal => ({
  categoryId: anId(),
  categoryType: aCategoryType(),
  budgetAmount: Money.ZERO,
  date: aPastDate(),
  total: anAmount(),
});

export const aCategoryDayTotal = (overrides?: Partial<CategoryDayTotal>): CategoryDayTotal => ({
  ...defaultCategoryDayTotal(),
  ...overrides,
});
