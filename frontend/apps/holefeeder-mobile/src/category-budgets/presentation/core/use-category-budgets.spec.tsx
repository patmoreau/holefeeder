import { DateIntervalTypes, DateOnly, Money, Result } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { aCategoryAmounts } from '@/category-budgets/__tests__/category-amounts-for-test';
import { CategoryBudgetsRepositoryInMemory } from '@/category-budgets/__tests__/category-budgets-repository-in-memory';
import { RepositoryContextForTest } from '@/shared/repositories/__tests__/RepositoryContextForTest';
import { TodayProvider } from '@/shared/today/presentation/TodayProvider';
import { useCategoryBudgets } from './use-category-budgets';

const mockUseSettings = jest.fn();
jest.mock('@/shared/presentation/core/use-settings', () => ({
  useSettings: () => mockUseSettings(),
}));

describe('useCategoryBudgets', () => {
  let categoryBudgetsRepository: CategoryBudgetsRepositoryInMemory;

  const createHook = async () =>
    renderHook(() => useCategoryBudgets(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <TodayProvider>
          <RepositoryContextForTest repositories={{ categoryBudgetsRepository }}>{children}</RepositoryContextForTest>
        </TodayProvider>
      ),
    });

  beforeEach(() => {
    categoryBudgetsRepository = CategoryBudgetsRepositoryInMemory();
    mockUseSettings.mockReturnValue(
      Result.success(aSettings({ effectiveDate: DateOnly.valid('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 }))
    );
  });

  it('emits the budgets of the current period', async () => {
    const groceries = aCategoryAmounts({ budgetAmount: Money.valid(650), spentAmount: Money.valid(700) });
    categoryBudgetsRepository.add(groceries);

    const { result } = await createHook();

    await waitFor(() => expect(result.current).not.toBeLoading());
    expect(result.current.isSuccess && result.current.value.budgets).toMatchObject([{ ...groceries, excessAmount: 50, status: 'over' }]);
  });

  it('waits for the settings rather than assuming a period', async () => {
    mockUseSettings.mockReturnValue(Result.loading());

    const { result } = await createHook();

    expect(result.current).toBeLoading();
    expect(categoryBudgetsRepository.watchedPeriods()).toEqual([]);
  });

  it('moves to the next period at midnight', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2027, 0, 31, 23, 59, 0));
    await createHook();

    await act(async () => jest.advanceTimersByTime(60_000));

    await waitFor(() => expect(categoryBudgetsRepository.watchedPeriods().at(-1)).toEqual({ start: '2027-02-01', end: '2027-02-28' }));
    jest.useRealTimers();
  });
});
