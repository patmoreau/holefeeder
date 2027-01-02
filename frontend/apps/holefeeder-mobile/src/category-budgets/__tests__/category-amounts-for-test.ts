import { Money } from '@holefeeder/shared/core';
import { aColor, anAmount, anId, aString } from '@holefeeder/shared/testkit';
import { CategoryAmounts } from '../core/category-amounts';

const defaultCategoryAmounts = (): CategoryAmounts => ({
  categoryId: anId(),
  categoryName: aString(),
  color: aColor(),
  budgetAmount: Money.valid(500),
  spentAmount: anAmount(),
});

export const aCategoryAmounts = (overrides?: Partial<CategoryAmounts>): CategoryAmounts => ({
  ...defaultCategoryAmounts(),
  ...overrides,
});
