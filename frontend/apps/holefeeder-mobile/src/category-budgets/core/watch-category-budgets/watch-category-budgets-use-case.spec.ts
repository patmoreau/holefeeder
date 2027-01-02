import { type AsyncResult, CategoryTypes, DateIntervalTypes, DateOnly, Money } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { aCategoryAmounts } from '@/category-budgets/__tests__/category-amounts-for-test';
import { CategoryBudgetsRepositoryInMemory } from '@/category-budgets/__tests__/category-budgets-repository-in-memory';
import { aCashflowVariation } from '@/flows/core/flows/__tests__/cashflow-variation-for-test';
import { FlowsRepositoryInMemory } from '@/flows/core/flows/__tests__/flows-repository-in-memory';
import { CashflowVariation } from '@/flows/core/flows/cashflow-variation';
import { CategoryBudgets, WatchCategoryBudgetsUseCase } from './watch-category-budgets-use-case';

describe('WatchCategoryBudgetsUseCase', () => {
  const asOf = DateOnly.valid('2027-01-18');
  const settings = aSettings({ effectiveDate: DateOnly.valid('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 });
  const restaurants = aCategoryAmounts({ budgetAmount: Money.valid(250), spentAmount: Money.valid(100) });
  let repository: CategoryBudgetsRepositoryInMemory;
  let flows: FlowsRepositoryInMemory;

  const aBill = (overrides: Partial<CashflowVariation>) =>
    aCashflowVariation({
      categoryId: restaurants.categoryId,
      categoryType: CategoryTypes.expense,
      amount: Money.valid(80),
      effectiveDate: DateOnly.valid('2027-01-25'),
      intervalType: DateIntervalTypes.monthly,
      frequency: 1,
      lastPaidDate: undefined,
      lastCashflowDate: undefined,
      ...overrides,
    });

  const watch = () => {
    let latest: AsyncResult<CategoryBudgets> | undefined;
    WatchCategoryBudgetsUseCase(settings, repository, flows, asOf).watch((result) => (latest = result))();
    return latest;
  };

  const upcomingOf = (result: AsyncResult<CategoryBudgets> | undefined) =>
    result?.isSuccess ? result.value.budgets.map((budget) => budget.upcomingAmount) : undefined;

  beforeEach(() => {
    repository = CategoryBudgetsRepositoryInMemory();
    flows = FlowsRepositoryInMemory();
  });

  it('measures each budget against the current period', () => {
    repository.add(restaurants);

    const result = watch();

    expect(repository.watchedPeriods()).toEqual([{ start: '2027-01-01', end: '2027-01-31' }]);
    expect(result?.isSuccess && result.value.period).toEqual({
      start: '2027-01-01',
      end: '2027-01-31',
      elapsedShare: 18 / 31,
      daysLeft: 13,
    });
    expect(result?.isSuccess && result.value.budgets).toMatchObject([
      { ...restaurants, upcomingAmount: 0, remainingAmount: 150, elapsedShare: 18 / 31, status: 'onTrack' },
    ]);
  });

  it('adds up every bill of the category due by the end of the period', () => {
    repository.add(restaurants);
    flows.addCashflowVariations(
      aBill({}),
      aBill({ amount: Money.valid(5.5), effectiveDate: DateOnly.valid('2027-01-19'), intervalType: DateIntervalTypes.weekly })
    );

    expect(upcomingOf(watch())).toEqual([91]);
  });

  it('includes an overdue bill and one due on the last day', () => {
    repository.add(restaurants);
    flows.addCashflowVariations(
      aBill({ effectiveDate: DateOnly.valid('2027-01-10') }),
      aBill({ amount: Money.valid(20), effectiveDate: DateOnly.valid('2027-01-31') })
    );

    expect(upcomingOf(watch())).toEqual([100]);
  });

  it('leaves out bills of the next period, already paid or of another category', () => {
    repository.add(restaurants);
    flows.addCashflowVariations(
      aBill({ effectiveDate: DateOnly.valid('2027-02-01') }),
      aBill({
        effectiveDate: DateOnly.valid('2027-01-10'),
        lastPaidDate: DateOnly.valid('2027-01-10'),
        lastCashflowDate: DateOnly.valid('2027-01-10'),
      }),
      aBill({ categoryId: aCategoryAmounts().categoryId })
    );

    expect(upcomingOf(watch())).toEqual([0]);
  });

  it('has no budgets when no category has one', () => {
    const result = watch();

    expect(result?.isSuccess && result.value.budgets).toEqual([]);
  });

  it('finds the budget of a category, and none for a category without one', () => {
    repository.add(aCategoryAmounts(), restaurants);

    const result = watch()!;

    expect(CategoryBudgets.find(result, restaurants.categoryId)).toMatchObject(restaurants);
    expect(CategoryBudgets.find(result, aCategoryAmounts().categoryId)).toBeUndefined();
  });

  it('is loading until both the amounts and the bills are known', () => {
    repository.isLoading();

    expect(watch()).toBeLoading();
  });

  it('reports a failure to read the amounts', () => {
    repository.isFailing(['boom']);

    expect(watch()).toBeFailureWithErrors(['boom']);
  });
});
