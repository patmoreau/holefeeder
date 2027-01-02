import { CategoryTypes, DateIntervalTypes, DateOnly, Money, Result } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { FlowsRepositoryInMemory } from '@/flows/core/flows/__tests__/flows-repository-in-memory';
import { RepositoryContextForTest } from '@/shared/repositories/__tests__/RepositoryContextForTest';
import { TodayContext } from '@/shared/today/presentation/TodayProvider';
import { aCategoryDayTotal } from '@/statistics/__tests__/category-day-total-for-test';
import { InsightsRepositoryInMemory } from '@/statistics/__tests__/insights-repository-in-memory';
import { useProjection } from '@/statistics/presentation/core/use-projection';

const mockUseSettings = jest.fn();
jest.mock('@/shared/presentation/core/use-settings', () => ({
  useSettings: () => mockUseSettings(),
}));

describe('useProjection', () => {
  let insightsRepository: InsightsRepositoryInMemory;

  const createHook = async (initialProps = { count: 3 }) =>
    renderHook(({ count }: { count: number }) => useProjection(count), {
      initialProps,
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <TodayContext.Provider value={DateOnly.valid('2026-11-10')}>
          <RepositoryContextForTest repositories={{ insightsRepository, flowRepository: FlowsRepositoryInMemory() }}>
            {children}
          </RepositoryContextForTest>
        </TodayContext.Provider>
      ),
    });

  beforeEach(() => {
    insightsRepository = InsightsRepositoryInMemory();
    mockUseSettings.mockReturnValue(
      Result.success(aSettings({ effectiveDate: DateOnly.valid('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 }))
    );
    insightsRepository.addCategoryDayTotals(
      aCategoryDayTotal({ categoryType: CategoryTypes.expense, budgetAmount: Money.valid(500), date: undefined })
    );
  });

  it('projects from the current period on', async () => {
    const { result } = await createHook();

    await waitFor(() => expect(result.current.isSuccess && result.current.value.totals.expenses).toBe(1500));

    expect(result.current.isSuccess && result.current.value.projected.map((period) => period.from)).toEqual([
      '2026-11-01',
      '2026-12-01',
      '2027-01-01',
    ]);
  });

  it('follows the number of periods', async () => {
    const { result, rerender } = await createHook();
    await waitFor(() => expect(result.current.isSuccess && result.current.value.totals.expenses).toBe(1500));

    await act(async () => rerender({ count: 6 }));

    await waitFor(() => expect(result.current.isSuccess && result.current.value.totals.expenses).toBe(3000));
    expect(result.current.isSuccess && result.current.value.projected).toHaveLength(6);
  });

  it('is loading while the repository is loading', async () => {
    insightsRepository.isLoading();

    const { result } = await createHook();

    expect(result.current).toBeLoading();
  });

  it('propagates a repository failure', async () => {
    insightsRepository.isFailing(['boom']);

    const { result } = await createHook();

    await waitFor(() => expect(result.current).toBeFailureWithErrors(['boom']));
  });
});
