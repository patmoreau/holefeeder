import { type AsyncResult, type DateInterval } from '@holefeeder/shared/core';
import { CategoryAmounts } from './category-amounts';

export type CategoryBudgetsRepository = {
  watchBudgetedCategories: (onDataChange: (result: AsyncResult<CategoryAmounts[]>) => void, period: DateInterval) => () => void;
};
