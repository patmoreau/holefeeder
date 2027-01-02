import { Id, Money } from '@holefeeder/shared/core';

export type CategoryAmounts = {
  categoryId: Id;
  categoryName: string;
  color: string;
  budgetAmount: Money;
  spentAmount: Money;
};
