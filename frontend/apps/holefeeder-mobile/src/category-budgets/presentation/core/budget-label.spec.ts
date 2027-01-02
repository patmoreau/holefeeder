import { Money } from '@holefeeder/shared/core';
import { aCategoryAmounts } from '@/category-budgets/__tests__/category-amounts-for-test';
import { CategoryBudget } from '@/category-budgets/core/category-budget';
import { tk } from '@/i18n/translations';
import { BudgetLabel } from './budget-label';

describe('BudgetLabel', () => {
  const budgetOf = (spent: number, upcoming = 0) =>
    CategoryBudget.of(aCategoryAmounts({ budgetAmount: Money.valid(250), spentAmount: Money.valid(spent) }), Money.valid(upcoming), 0.5);

  it.each([
    ['on track', budgetOf(50), { key: tk.categoryBudgets.left, amount: 200, tone: 'positive' }],
    ['to watch', budgetOf(228), { key: tk.categoryBudgets.left, amount: 22, tone: 'warning' }],
    ['fully used', budgetOf(250), { key: tk.categoryBudgets.used, amount: 0, tone: 'warning' }],
    ['expected to go over', budgetOf(200, 70), { key: tk.categoryBudgets.overExpected, amount: 20, tone: 'negative' }],
    ['over', budgetOf(290), { key: tk.categoryBudgets.over, amount: 40, tone: 'negative' }],
  ])('describes a budget %s', (_, budget, expected) => {
    expect(BudgetLabel.of(budget)).toEqual(expected);
  });
});
