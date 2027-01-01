import { CategoryTypes, DateIntervalTypes, DateOnly, Money, Result } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { RepositoryContextForTest } from '@/shared/repositories/__tests__/RepositoryContextForTest';
import { TodayContext } from '@/shared/today/presentation/TodayProvider';
import { ProjectionBaseline } from '@/statistics/core/projection-baseline';
import { useProjection } from '@/statistics/presentation/core/use-projection';
import { aSummaryData } from '@/summary/__tests__/summary-data-for-test';
import { SummaryRepositoryInMemory } from '@/summary/__tests__/summary-repository-in-memory';

const mockUseSettings = jest.fn();
jest.mock('@/shared/presentation/core/use-settings', () => ({
  useSettings: () => mockUseSettings(),
}));

type Choices = { count: number; baseline: ProjectionBaseline };

describe('useProjection', () => {
  let summaryRepository: SummaryRepositoryInMemory;

  const createHook = async (initialProps: Choices = { count: 3, baseline: 'average' }) =>
    renderHook(({ count, baseline }: Choices) => useProjection(count, baseline), {
      initialProps,
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <TodayContext.Provider value={DateOnly.valid('2026-11-10')}>
          <RepositoryContextForTest repositories={{ summaryRepository }}>{children}</RepositoryContextForTest>
        </TodayContext.Provider>
      ),
    });

  beforeEach(() => {
    summaryRepository = SummaryRepositoryInMemory();
    mockUseSettings.mockReturnValue(
      Result.success(aSettings({ effectiveDate: DateOnly.valid('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 }))
    );
    summaryRepository.add(
      aSummaryData({ type: CategoryTypes.gain, date: DateOnly.valid('2026-09-01'), total: Money.valid(1000) }),
      aSummaryData({ type: CategoryTypes.gain, date: DateOnly.valid('2026-10-01'), total: Money.valid(3000) })
    );
  });

  it('projects from the current period on', async () => {
    const { result } = await createHook();

    await waitFor(() => expect(result.current.isSuccess && result.current.value.gains).toBe(2000));

    expect(result.current.isSuccess && result.current.value.projected.map((period) => period.from)).toEqual([
      '2026-11-01',
      '2026-12-01',
      '2027-01-01',
    ]);
  });

  it('follows the choices', async () => {
    const { result, rerender } = await createHook();
    await waitFor(() => expect(result.current.isSuccess && result.current.value.gains).toBe(2000));

    await act(async () => rerender({ count: 6, baseline: 'lastPeriod' }));

    await waitFor(() => expect(result.current.isSuccess && result.current.value.gains).toBe(3000));
    expect(result.current.isSuccess && result.current.value.projected).toHaveLength(6);
  });

  it('is loading while the repository is loading', async () => {
    summaryRepository.isLoading();

    const { result } = await createHook();

    expect(result.current).toBeLoading();
  });

  it('propagates a repository failure', async () => {
    summaryRepository.isFailing(['boom']);

    const { result } = await createHook();

    await waitFor(() => expect(result.current).toBeFailureWithErrors(['boom']));
  });
});
