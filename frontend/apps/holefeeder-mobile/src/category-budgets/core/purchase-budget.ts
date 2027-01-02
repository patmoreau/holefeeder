import { DateOnly, Id, Money } from '@holefeeder/shared/core';
import { BudgetPeriod } from './budget-period';
import { CategoryBudget } from './category-budget';
import { type CategoryBudgets } from './watch-category-budgets/watch-category-budgets-use-case';

export type PurchaseDetails = { categoryId: Id; date: DateOnly; amount: number };

export type PurchaseBudget = { before: CategoryBudget; after: CategoryBudget };

const preview = ({ period, budgets }: CategoryBudgets, purchase: PurchaseDetails): PurchaseBudget | undefined => {
  const before = budgets.find((budget) => budget.categoryId === purchase.categoryId);
  if (!before || !BudgetPeriod.contains(period, purchase.date)) return undefined;

  const amount = Money.create(purchase.amount);
  if (!amount.isSuccess || Money.toCents(amount.value) === 0) return { before, after: before };

  const after = CategoryBudget.of(
    { ...before, spentAmount: Money.sum(before.spentAmount, amount.value) },
    before.upcomingAmount,
    period.elapsedShare
  );
  return { before, after };
};

export const PurchaseBudget = { preview: preview } as const;
