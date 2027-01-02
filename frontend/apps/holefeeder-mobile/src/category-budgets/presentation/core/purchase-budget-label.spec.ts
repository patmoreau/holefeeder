import { Money } from '@holefeeder/shared/core';
import { aCategoryAmounts } from '@/category-budgets/__tests__/category-amounts-for-test';
import { CategoryBudget } from '@/category-budgets/core/category-budget';
import { tk } from '@/i18n/translations';
import { PurchaseBudgetLabel } from './purchase-budget-label';

describe('PurchaseBudgetLabel', () => {
  const spentOf = (spent: number) =>
    CategoryBudget.of(aCategoryAmounts({ budgetAmount: Money.valid(250), spentAmount: Money.valid(spent) }), Money.ZERO, 0.5);

  it.each([
    ['leaves something', 100, 110, { key: tk.categoryBudgets.purchase.leaves, amount: 140, tone: 'positive' }],
    ['leaves little', 200, 228, { key: tk.categoryBudgets.purchase.leaves, amount: 22, tone: 'warning' }],
    ['uses it all', 200, 250, { key: tk.categoryBudgets.purchase.usesAll, amount: 0, tone: 'warning' }],
    ['goes over', 228, 263, { key: tk.categoryBudgets.purchase.exceeds, amount: 13, tone: 'negative' }],
    ['adds to an exceeded budget', 260, 290, { key: tk.categoryBudgets.purchase.exceedsMore, amount: 40, tone: 'negative' }],
  ])('describes a purchase that %s', (_, before, after, expected) => {
    expect(PurchaseBudgetLabel.of({ before: spentOf(before), after: spentOf(after) })).toEqual(expected);
  });

  it('describes the budget as it is before an amount is typed', () => {
    const budget = spentOf(228);

    expect(PurchaseBudgetLabel.of({ before: budget, after: budget })).toEqual({ key: tk.categoryBudgets.left, amount: 22, tone: 'warning' });
  });
});
