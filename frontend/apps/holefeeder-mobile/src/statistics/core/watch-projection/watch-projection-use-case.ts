import { type AsyncResult, DateOnly, Result, Settings } from '@holefeeder/shared/core';
import { CashflowVariation } from '@/flows/core/flows/cashflow-variation';
import { FlowsRepository } from '@/flows/core/flows/flows-repository';
import { CategoryDayTotal } from '../category-day-total';
import { InsightsRepository } from '../insights-repository';
import { Projection } from '../projection';

export const WatchProjectionUseCase = (
  settings: Settings,
  repository: InsightsRepository,
  flowsRepository: FlowsRepository,
  asOf: DateOnly,
  count: number
) => {
  const watch = (onDataChange: (result: AsyncResult<Projection>) => void): (() => void) => {
    let dayTotals: AsyncResult<CategoryDayTotal[]> = Result.loading();
    let schedules: AsyncResult<CashflowVariation[]> = Result.loading();

    const publish = () => {
      const combined = Result.combine({ dayTotals, schedules });
      onDataChange(
        combined.isSuccess ? Result.success(Projection.of(combined.value.dayTotals, combined.value.schedules, settings, asOf, count)) : combined
      );
    };

    const unsubscribes = [
      repository.watchCategoryDayTotals((result) => {
        dayTotals = result;
        publish();
      }),
      flowsRepository.watchCashflowVariations((result) => {
        schedules = result;
        publish();
      }),
    ];

    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  };

  return {
    watch: watch,
  };
};
