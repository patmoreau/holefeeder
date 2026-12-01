import { CategoryTypes, DateIntervalTypes, DateOnly, Money, Result } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { RepositoryContextForTest } from '@/shared/repositories/__tests__/RepositoryContextForTest';
import { TodayProvider } from '@/shared/today/presentation/TodayProvider';
import { aSummaryData } from '@/summary/__tests__/summary-data-for-test';
import { SummaryRepositoryInMemory } from '@/summary/__tests__/summary-repository-in-memory';
import { useSummary } from '@/summary/presentation/core/use-summary';

const mockUseSettings = jest.fn();
jest.mock('@/shared/presentation/core/use-settings', () => ({
  useSettings: () => mockUseSettings(),
}));

describe('useSummary', () => {
  let summaryRepository: SummaryRepositoryInMemory;

  const createHook = async () =>
    renderHook(() => useSummary(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <RepositoryContextForTest repositories={{ summaryRepository }}>{children}</RepositoryContextForTest>
      ),
    });

  beforeEach(() => {
    summaryRepository = SummaryRepositoryInMemory();
    mockUseSettings.mockReturnValue(Result.success(aSettings()));
  });

  it('emits a computed summary when the repository succeeds', async () => {
    const { result } = await createHook();

    await waitFor(() => expect(result.current).not.toBeLoading());

    expect(result.current.isSuccess).toBe(true);
  });

  it('is loading while the repository is loading', async () => {
    summaryRepository.isLoading();

    const { result } = await createHook();

    expect(result.current).toBeLoading();
  });

  it('propagates a repository failure', async () => {
    summaryRepository.isFailing(['boom']);

    const { result } = await createHook();

    await waitFor(() => expect(result.current).not.toBeLoading());

    expect(result.current).toBeFailureWithErrors(['boom']);
  });

  describe('when the day changes', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date(2026, 10, 30, 23, 59, 0));
      mockUseSettings.mockReturnValue(
        Result.success(aSettings({ effectiveDate: DateOnly.valid('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 }))
      );
    });

    afterEach(() => jest.useRealTimers());

    it('moves to the new period at midnight', async () => {
      summaryRepository.add(aSummaryData({ date: DateOnly.valid('2026-12-01'), type: CategoryTypes.expense, total: Money.valid(50) }));
      const { result } = await renderHook(() => useSummary(), {
        wrapper: ({ children }: { children: React.ReactNode }) => (
          <TodayProvider>
            <RepositoryContextForTest repositories={{ summaryRepository }}>{children}</RepositoryContextForTest>
          </TodayProvider>
        ),
      });
      await waitFor(() => expect(result.current.isSuccess && result.current.value.currentSpending).toBe(0));

      await act(async () => jest.advanceTimersByTime(60_000));

      await waitFor(() => expect(result.current.isSuccess && result.current.value.currentSpending).toBe(50));
    });
  });
});
