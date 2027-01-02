import { type AsyncResult, DateInterval, DateOnly, Id, Money, Result, Settings } from '@holefeeder/shared/core';
import { FlowsRepository } from '@/flows/core/flows/flows-repository';
import { UpcomingFlow } from '@/flows/core/flows/upcoming-flow';
import { WatchUpcomingFlowsUseCase } from '@/flows/core/flows/watch-upcoming/watch-upcoming-flows-use-case';
import { BudgetPeriod } from '../budget-period';
import { CategoryAmounts } from '../category-amounts';
import { CategoryBudget } from '../category-budget';
import { CategoryBudgetsRepository } from '../category-budgets-repository';

export type CategoryBudgets = { period: BudgetPeriod; budgets: CategoryBudget[] };

const find = (result: AsyncResult<CategoryBudgets>, categoryId: Id): CategoryBudget | undefined =>
  result.isSuccess ? result.value.budgets.find((budget) => budget.categoryId === categoryId) : undefined;

export const CategoryBudgets = { find: find } as const;

const upcomingAmountOf = (categoryId: Id, upcomingFlows: UpcomingFlow[]): Money =>
  Money.sum(...upcomingFlows.filter((flow) => flow.categoryId === categoryId).map((flow) => flow.amount));

export const WatchCategoryBudgetsUseCase = (
  settings: Settings,
  repository: CategoryBudgetsRepository,
  flowsRepository: FlowsRepository,
  asOf: DateOnly
) => {
  const watch = (onDataChange: (result: AsyncResult<CategoryBudgets>) => void): (() => void) => {
    const interval = DateInterval.createFrom(asOf, 0, settings.effectiveDate, settings.intervalType, settings.frequency);
    if (!interval.isSuccess) {
      onDataChange(interval);
      return () => {};
    }

    const period = BudgetPeriod.of(interval.value, asOf);
    let amounts: AsyncResult<CategoryAmounts[]> = Result.loading();
    let upcomingFlows: AsyncResult<UpcomingFlow[]> = Result.loading();

    const publish = () => {
      const combined = Result.combine({ amounts, upcomingFlows });
      if (!combined.isSuccess) {
        onDataChange(combined);
        return;
      }

      const loaded = combined.value;
      onDataChange(
        Result.success({
          period,
          budgets: loaded.amounts.map((category) =>
            CategoryBudget.of(category, upcomingAmountOf(category.categoryId, loaded.upcomingFlows), period.elapsedShare)
          ),
        })
      );
    };

    const unsubscribes = [
      repository.watchBudgetedCategories((result) => {
        amounts = result;
        publish();
      }, interval.value),
      WatchUpcomingFlowsUseCase(settings, flowsRepository, asOf).watch((result) => {
        upcomingFlows = result;
        publish();
      }),
    ];

    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  };

  return { watch: watch };
};
