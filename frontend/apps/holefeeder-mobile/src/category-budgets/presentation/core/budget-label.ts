import { Money } from '@holefeeder/shared/core';
import { type BudgetStatus, CategoryBudget } from '@/category-budgets/core/category-budget';
import { tk } from '@/i18n/translations';

export type BudgetTone = 'positive' | 'warning' | 'negative' | 'neutral';

const describe: Record<BudgetStatus, (budget: CategoryBudget) => { key: string; amount: Money; tone: BudgetTone }> = {
  onTrack: (budget) => ({ key: tk.categoryBudgets.left, amount: budget.remainingAmount, tone: 'positive' }),
  watch: (budget) => ({ key: tk.categoryBudgets.left, amount: budget.remainingAmount, tone: 'warning' }),
  used: () => ({ key: tk.categoryBudgets.used, amount: Money.ZERO, tone: 'neutral' }),
  overExpected: (budget) => ({ key: tk.categoryBudgets.overExpected, amount: budget.excessAmount, tone: 'negative' }),
  over: (budget) => ({ key: tk.categoryBudgets.over, amount: budget.excessAmount, tone: 'negative' }),
};

const of = (budget: CategoryBudget) => describe[budget.status](budget);

export const BudgetLabel = { of: of } as const;
