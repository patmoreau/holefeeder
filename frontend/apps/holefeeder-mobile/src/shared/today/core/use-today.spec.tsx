import { act, renderHook } from '@testing-library/react-native';
import React from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useRefreshToday, useToday } from '@/shared/today/core/use-today';
import { TodayProvider } from '@/shared/today/presentation/TodayProvider';

describe('useToday', () => {
  let handlers: ((state: AppStateStatus) => void)[];
  let removals: number;

  const createHook = async () =>
    renderHook(() => useToday(), {
      wrapper: ({ children }: { children: React.ReactNode }) => <TodayProvider>{children}</TodayProvider>,
    });

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 10, 30, 23, 59, 0));
    handlers = [];
    removals = 0;
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, handler) => {
      handlers.push(handler);
      return { remove: () => removals++ };
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('returns the local date', async () => {
    const { result } = await createHook();

    expect(result.current).toBe('2026-11-30');
  });

  it('moves to the next day at midnight while the app is open', async () => {
    const { result } = await createHook();

    await act(async () => jest.advanceTimersByTime(60_000));

    expect(result.current).toBe('2026-12-01');
  });

  it('keeps moving at every midnight', async () => {
    const { result } = await createHook();

    await act(async () => jest.advanceTimersByTime(60_000 + 24 * 60 * 60_000));

    expect(result.current).toBe('2026-12-02');
  });

  it('catches up when the app comes back after the day changed', async () => {
    const { result } = await createHook();
    jest.setSystemTime(new Date(2026, 11, 3, 8, 0, 0));

    await act(async () => handlers.forEach((handler) => handler('active')));

    expect(result.current).toBe('2026-12-03');
  });

  it('waits for the app to come back before moving the day', async () => {
    const { result } = await createHook();
    jest.setSystemTime(new Date(2026, 11, 3, 8, 0, 0));

    await act(async () => handlers.forEach((handler) => handler('background')));

    expect(result.current).toBe('2026-11-30');
  });

  it('moves the day when refreshed', async () => {
    const { result } = await renderHook(() => ({ today: useToday(), refresh: useRefreshToday() }), {
      wrapper: ({ children }: { children: React.ReactNode }) => <TodayProvider>{children}</TodayProvider>,
    });
    jest.setSystemTime(new Date(2026, 11, 3, 8, 0, 0));

    await act(async () => result.current.refresh());

    expect(result.current.today).toBe('2026-12-03');
  });

  it('stops listening when unmounted', async () => {
    const setTimeoutSpy = jest.spyOn(global, 'setTimeout');
    const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
    const { unmount } = await createHook();
    const midnight = setTimeoutSpy.mock.results[setTimeoutSpy.mock.calls.findIndex(([, delay]) => delay === 60_000)].value;

    await unmount();

    expect(removals).toBe(1);
    expect(clearTimeoutSpy).toHaveBeenCalledWith(midnight);
  });

  it('falls back to the date of the render without a provider', async () => {
    const { result } = await renderHook(() => useToday());

    expect(result.current).toBe('2026-11-30');
  });
});
