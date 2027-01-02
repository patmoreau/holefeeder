import { Money } from '@holefeeder/shared/core';
import { CategoryAmounts } from './category-amounts';

export type BudgetStatus = 'onTrack' | 'watch' | 'used' | 'overExpected' | 'over';

export type CategoryBudget = CategoryAmounts & {
  upcomingAmount: Money;
  usedAmount: Money;
  remainingAmount: Money;
  excessAmount: Money;
  usedShare: number;
  usedPercentage: number;
  elapsedShare: number;
  status: BudgetStatus;
};

const WATCH_FROM_SHARE = 0.8;

const NEEDS_ATTENTION: readonly BudgetStatus[] = ['watch', 'used', 'overExpected', 'over'];

const statusOf = (spentCents: number, usedCents: number, budgetCents: number, elapsedShare: number): BudgetStatus => {
  if (spentCents > budgetCents) return 'over';
  if (usedCents > budgetCents) return 'overExpected';
  if (usedCents === budgetCents) return 'used';

  const usedShare = usedCents / budgetCents;
  return usedShare >= WATCH_FROM_SHARE && usedShare > elapsedShare ? 'watch' : 'onTrack';
};

const percentageOf = (usedCents: number, budgetCents: number): number => {
  const percentage = (usedCents * 100) / budgetCents;
  return usedCents > budgetCents ? Math.ceil(percentage) : Math.floor(percentage);
};

const of = (amounts: CategoryAmounts, upcomingAmount: Money, elapsedShare: number): CategoryBudget => {
  const budgetCents = Money.toCents(amounts.budgetAmount);
  const spentCents = Money.toCents(amounts.spentAmount);
  const usedCents = spentCents + Money.toCents(upcomingAmount);

  return {
    ...amounts,
    upcomingAmount,
    usedAmount: Money.fromCents(usedCents),
    remainingAmount: Money.fromCents(Math.max(0, budgetCents - usedCents)),
    excessAmount: Money.fromCents(Math.max(0, usedCents - budgetCents)),
    usedShare: usedCents / budgetCents,
    usedPercentage: percentageOf(usedCents, budgetCents),
    elapsedShare,
    status: statusOf(spentCents, usedCents, budgetCents, elapsedShare),
  };
};

const needsAttention = (budget: CategoryBudget): boolean => NEEDS_ATTENTION.includes(budget.status);

const needingAttention = (budgets: CategoryBudget[], limit?: number): CategoryBudget[] =>
  budgets
    .filter(needsAttention)
    .sort((a, b) => b.usedShare - a.usedShare)
    .slice(0, limit);

export const CategoryBudget = { of: of, needingAttention: needingAttention } as const;
