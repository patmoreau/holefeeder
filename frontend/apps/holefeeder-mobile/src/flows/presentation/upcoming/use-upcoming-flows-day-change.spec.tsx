import { DateIntervalTypes, DateOnly, Result } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { aCashflowVariation } from '@/flows/core/flows/__tests__/cashflow-variation-for-test';
import { FlowsRepositoryInMemory } from '@/flows/core/flows/__tests__/flows-repository-in-memory';
import { useUpcomingFlows } from '@/flows/presentation/upcoming/use-upcoming-flows';
import { RepositoryContextForTest } from '@/shared/repositories/__tests__/RepositoryContextForTest';
import { TodayProvider } from '@/shared/today/presentation/TodayProvider';

const mockUseSettings = jest.fn();
jest.mock('@/shared/presentation/core/use-settings', () => ({
  useSettings: () => mockUseSettings(),
}));

describe('useUpcomingFlows', () => {
  let flowRepository: FlowsRepositoryInMemory;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 10, 30, 23, 59, 0));
    flowRepository = FlowsRepositoryInMemory();
    mockUseSettings.mockReturnValue(
      Result.success(aSettings({ effectiveDate: DateOnly.valid('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 }))
    );
  });

  afterEach(() => jest.useRealTimers());

  it('lists the next period flows from midnight', async () => {
    const bill = aCashflowVariation({
      effectiveDate: DateOnly.valid('2026-12-05'),
      intervalType: DateIntervalTypes.oneTime,
      frequency: 1,
      lastPaidDate: undefined,
      lastCashflowDate: undefined,
    });
    flowRepository.addCashflowVariations(bill);
    const { result } = await renderHook(() => useUpcomingFlows(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <TodayProvider>
          <RepositoryContextForTest repositories={{ flowRepository }}>{children}</RepositoryContextForTest>
        </TodayProvider>
      ),
    });
    await waitFor(() => expect(result.current).toBeSuccessWithValue([]));

    await act(async () => jest.advanceTimersByTime(60_000));

    await waitFor(() => expect(result.current.isSuccess && result.current.value.map((flow) => flow.id)).toEqual([bill.id]));
  });
});
