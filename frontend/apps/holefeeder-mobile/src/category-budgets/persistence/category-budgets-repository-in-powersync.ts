import { type AsyncResult, CategoryTypes, type DateInterval, Id, Money } from '@holefeeder/shared/core';
import { AbstractPowerSyncDatabase } from '@powersync/common';
import { CategoryAmounts } from '@/category-budgets/core/category-amounts';
import { CategoryBudgetsRepository } from '@/category-budgets/core/category-budgets-repository';
import { watchQuery } from '@/shared/persistence/watch-query';

type CategoryAmountsRow = {
  categoryId: string;
  categoryName: string;
  color: string;
  budgetAmount: number;
  spentAmount: number;
};

export const CategoryBudgetsRepositoryInPowersync = (db: AbstractPowerSyncDatabase): CategoryBudgetsRepository => {
  const watchBudgetedCategories = (onDataChange: (result: AsyncResult<CategoryAmounts[]>) => void, period: DateInterval) =>
    watchQuery<CategoryAmountsRow, CategoryAmounts>(
      db,
      `
        SELECT c.id                       AS categoryId,
               c.name                     AS categoryName,
               c.color                    AS color,
               c.budget_amount            AS budgetAmount,
               COALESCE(SUM(t.amount), 0) AS spentAmount
        FROM categories c
               LEFT JOIN transactions t ON t.category_id = c.id AND t.date >= ? AND t.date <= ?
        WHERE c.system = 0
          AND lower(c.type) = ?
          AND c.budget_amount > 0
        GROUP BY c.id, c.name, c.color, c.budget_amount
        ORDER BY c.name
      `,
      [period.start, period.end, CategoryTypes.expense],
      (row) => ({
        categoryId: Id.valid(row.categoryId),
        categoryName: row.categoryName,
        color: row.color,
        budgetAmount: Money.fromCents(row.budgetAmount),
        spentAmount: Money.fromCents(row.spentAmount),
      }),
      onDataChange,
      'watchBudgetedCategories'
    );

  return { watchBudgetedCategories: watchBudgetedCategories };
};
