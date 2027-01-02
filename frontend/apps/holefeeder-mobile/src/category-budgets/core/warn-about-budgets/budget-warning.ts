import { BudgetPeriod } from '../budget-period';
import { CategoryBudget } from '../category-budget';

export type BudgetWarningLevel = 'watch' | 'over';

export type BudgetWarning = { level: BudgetWarningLevel; budget: CategoryBudget; period: BudgetPeriod };

const of = (budget: CategoryBudget, period: BudgetPeriod): BudgetWarning => ({
  level: budget.status === 'over' ? 'over' : 'watch',
  budget,
  period,
});

export const BudgetWarning = { of: of } as const;
