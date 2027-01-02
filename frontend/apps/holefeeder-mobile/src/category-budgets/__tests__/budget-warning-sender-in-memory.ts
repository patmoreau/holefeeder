import { Result } from '@holefeeder/shared/core';
import { BudgetWarning } from '../core/warn-about-budgets/budget-warning';
import { BudgetWarningSender, BudgetWarningSenderErrors } from '../core/warn-about-budgets/budget-warning-sender';

export type BudgetWarningSenderInMemory = BudgetWarningSender & {
  isFailing: (failing: boolean) => void;
  sent: () => { category: string; level: string }[];
};

export const BudgetWarningSenderInMemory = (): BudgetWarningSenderInMemory => {
  const warnings: BudgetWarning[] = [];
  let failing = false;

  return {
    send: async (warning: BudgetWarning) => {
      if (failing) return Result.failure([BudgetWarningSenderErrors.sendFailed]);
      warnings.push(warning);
      return Result.success();
    },
    isFailing: (value: boolean) => (failing = value),
    sent: () => warnings.map(({ budget, level }) => ({ category: budget.categoryName, level })),
  };
};
