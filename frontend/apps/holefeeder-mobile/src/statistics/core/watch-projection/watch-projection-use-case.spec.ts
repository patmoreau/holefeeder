import { CategoryTypes, type AsyncResult, DateIntervalTypes, DateOnly, Money } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { aCashflowVariation } from '@/flows/core/flows/__tests__/cashflow-variation-for-test';
import { FlowsRepositoryInMemory } from '@/flows/core/flows/__tests__/flows-repository-in-memory';
import { aCategoryDayTotal } from '@/statistics/__tests__/category-day-total-for-test';
import { InsightsRepositoryInMemory } from '@/statistics/__tests__/insights-repository-in-memory';
import { Projection } from '../projection';
import { WatchProjectionUseCase } from './watch-projection-use-case';

describe('WatchProjectionUseCase', () => {
  const settings = aSettings({ effectiveDate: DateOnly.valid('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 });
  let repository: InsightsRepositoryInMemory;
  let flows: FlowsRepositoryInMemory;

  beforeEach(() => {
    repository = InsightsRepositoryInMemory();
    flows = FlowsRepositoryInMemory();
  });

  const watch = () => {
    let latest: AsyncResult<Projection> | undefined;
    WatchProjectionUseCase(settings, repository, flows, DateOnly.valid('2026-11-10'), 3).watch((result) => (latest = result))();
    return latest;
  };

  it('projects the watched budgets and recurring flows', () => {
    const food = aCategoryDayTotal({ categoryType: CategoryTypes.expense, budgetAmount: Money.valid(500), date: undefined, total: Money.ZERO });
    const salary = aCategoryDayTotal({ categoryType: CategoryTypes.gain, date: undefined, total: Money.ZERO });
    repository.addCategoryDayTotals(food, salary);
    flows.addCashflowVariations(
      aCashflowVariation({
        categoryId: salary.categoryId,
        categoryType: CategoryTypes.gain,
        amount: Money.valid(4200),
        effectiveDate: DateOnly.valid('2026-11-15'),
        intervalType: DateIntervalTypes.monthly,
        frequency: 1,
        lastPaidDate: undefined,
        lastCashflowDate: undefined,
      })
    );

    const result = watch();

    expect(result?.isSuccess && result.value.totals).toEqual({ gains: 12600, expenses: 1500, net: 11100 });
  });

  it.each([
    ['the category totals', () => repository.isFailing(['error'])],
    ['the recurring flows', () => flows.isFailing(['error'])],
  ])('returns failure when %s fail', (_, fail) => {
    fail();

    expect(watch()).toBeFailureWithErrors(['error']);
  });

  it.each([
    ['the category totals', () => repository.isLoading()],
    ['the recurring flows', () => flows.isLoading()],
  ])('returns loading while %s are loading', (_, load) => {
    load();

    expect(watch()).toBeLoading();
  });
});
