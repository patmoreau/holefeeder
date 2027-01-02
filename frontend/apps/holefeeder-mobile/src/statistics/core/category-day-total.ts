import { CategoryType, DateOnly, Id, Money } from '@holefeeder/shared/core';

export type CategoryDayTotal = {
  categoryId: Id;
  categoryType: CategoryType;
  budgetAmount: Money;
  date?: DateOnly;
  total: Money;
};
