import { Result } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { RepositoryContextForTest } from '@/shared/repositories/__tests__/RepositoryContextForTest';
import { TodayProvider } from '@/shared/today/presentation/TodayProvider';
import { aCategorySpending } from '@/statistics/__tests__/category-spending-for-test';
import { InsightsRepositoryInMemory } from '@/statistics/__tests__/insights-repository-in-memory';
import { useCategorySpending } from '@/statistics/presentation/core/use-category-spending';

const mockUseSettings = jest.fn();
jest.mock('@/shared/presentation/core/use-settings', () => ({
  useSettings: () => mockUseSettings(),
}));

describe('useCategorySpending', () => {
  let insightsRepository: InsightsRepositoryInMemory;

  const createHook = async () =>
    renderHook(() => useCategorySpending(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <RepositoryContextForTest repositories={{ insightsRepository }}>{children}</RepositoryContextForTest>
      ),
    });

  beforeEach(() => {
    insightsRepository = InsightsRepositoryInMemory();
    mockUseSettings.mockReturnValue(Result.success(aSettings()));
  });

  it('emits the category spending when the repository succeeds', async () => {
    const items = [aCategorySpending(), aCategorySpending()];
    insightsRepository.addCategorySpending(...items);

    const { result } = await createHook();

    await waitFor(() => expect(result.current).not.toBeLoading());

    expect(result.current).toBeSuccessWithValue(items);
  });

  it('is loading while the repository is loading', async () => {
    insightsRepository.isLoading();

    const { result } = await createHook();

    expect(result.current).toBeLoading();
  });

  it('propagates a repository failure', async () => {
    insightsRepository.isFailing(['boom']);

    const { result } = await createHook();

    await waitFor(() => expect(result.current).not.toBeLoading());

    expect(result.current).toBeFailureWithErrors(['boom']);
  });

  it('watches the new day from midnight', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 10, 30, 23, 59, 0));
    await renderHook(() => useCategorySpending(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <TodayProvider>
          <RepositoryContextForTest repositories={{ insightsRepository }}>{children}</RepositoryContextForTest>
        </TodayProvider>
      ),
    });

    await act(async () => jest.advanceTimersByTime(60_000));

    await waitFor(() => expect(insightsRepository.watchedDates().at(-1)).toBe('2026-12-01'));
    jest.useRealTimers();
  });
});
