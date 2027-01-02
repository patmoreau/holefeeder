import { Money } from '@holefeeder/shared/core';
import { PurchaseBudget } from '@/category-budgets/core/purchase-budget';
import { tk } from '@/i18n/translations';
import { BudgetLabel } from './budget-label';

const isExceeded = (amount: Money): boolean => Money.toCents(amount) > 0;

const keyOf = ({ before, after }: PurchaseBudget): string => {
  if (isExceeded(before.excessAmount)) return tk.categoryBudgets.purchase.exceedsMore;
  if (isExceeded(after.excessAmount)) return tk.categoryBudgets.purchase.exceeds;
  return after.status === 'used' ? tk.categoryBudgets.purchase.usesAll : tk.categoryBudgets.purchase.leaves;
};

const of = (purchase: PurchaseBudget): BudgetLabel => {
  const label = BudgetLabel.of(purchase.after);
  return purchase.after === purchase.before ? label : { ...label, key: keyOf(purchase) };
};

export const PurchaseBudgetLabel = { of: of } as const;
