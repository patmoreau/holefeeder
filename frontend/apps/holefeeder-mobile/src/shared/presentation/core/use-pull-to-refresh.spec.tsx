import { act, renderHook } from '@testing-library/react-native';
import React from 'react';
import { ResyncContext } from '@/shared/persistence/presentation/PowerSyncAuthProvider';
import { usePullToRefresh } from '@/shared/presentation/core/use-pull-to-refresh';
import { useToday } from '@/shared/today/core/use-today';
import { TodayProvider } from '@/shared/today/presentation/TodayProvider';

describe('usePullToRefresh', () => {
  let finishResync: () => void;
  let resyncs: number;

  const createHook = async () =>
    renderHook(() => ({ today: useToday(), pull: usePullToRefresh() }), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <TodayProvider>
          <ResyncContext.Provider
            value={() => {
              resyncs++;
              return new Promise<void>((resolve) => (finishResync = resolve));
            }}
          >
            {children}
          </ResyncContext.Provider>
        </TodayProvider>
      ),
    });

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 10, 30, 21, 0, 0));
    resyncs = 0;
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('moves the day and resyncs', async () => {
    const { result } = await createHook();
    jest.setSystemTime(new Date(2026, 11, 1, 8, 0, 0));

    await act(async () => {
      result.current.pull.refresh();
    });

    expect(result.current.today).toBe('2026-12-01');
    expect(resyncs).toBe(1);
  });

  it('finishes only when the resync finishes', async () => {
    const { result } = await createHook();
    let done = false;

    await act(async () => {
      result.current.pull.refresh().then(() => (done = true));
    });
    expect(done).toBe(false);

    await act(async () => finishResync());

    expect(done).toBe(true);
  });

  it('reports refreshing until the resync finishes', async () => {
    const { result } = await createHook();
    expect(result.current.pull.refreshing).toBe(false);

    await act(async () => {
      result.current.pull.refresh();
    });
    expect(result.current.pull.refreshing).toBe(true);

    await act(async () => finishResync());

    expect(result.current.pull.refreshing).toBe(false);
  });
});
