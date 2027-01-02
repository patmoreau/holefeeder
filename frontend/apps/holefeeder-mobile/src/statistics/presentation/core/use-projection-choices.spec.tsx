import { act, renderHook } from '@testing-library/react-native';
import React from 'react';
import { AppStorageInMemory } from '@/shared/__tests__/app-storage-in-memory';
import { useProjectionChoices } from '@/statistics/presentation/core/use-projection-choices';
import { ProjectionChoicesProvider } from '@/statistics/presentation/ProjectionChoicesProvider';

const PERIODS_KEY = 'app_settings_projection_periods';

describe('useProjectionChoices', () => {
  const createHook = async (storage: AppStorageInMemory) =>
    renderHook(() => useProjectionChoices(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <ProjectionChoicesProvider storage={storage}>{children}</ProjectionChoicesProvider>
      ),
    });

  it('defaults to six periods', async () => {
    const { result } = await createHook(AppStorageInMemory());

    expect(result.current.periodCount).toBe(6);
    expect(result.current.options).toEqual([3, 6, 12]);
  });

  it('restores the stored choice', async () => {
    const storage = AppStorageInMemory();
    storage.setString(PERIODS_KEY, '12');

    const { result } = await createHook(storage);

    expect(result.current.periodCount).toBe(12);
  });

  it('falls back to the default for an unknown stored value', async () => {
    const storage = AppStorageInMemory();
    storage.setString(PERIODS_KEY, '7');

    const { result } = await createHook(storage);

    expect(result.current.periodCount).toBe(6);
  });

  it('remembers the choice', async () => {
    const storage = AppStorageInMemory();
    const { result } = await createHook(storage);

    await act(async () => result.current.setPeriodCount(3));

    expect(result.current.periodCount).toBe(3);
    expect(storage.getString(PERIODS_KEY)).toBe('3');
  });

  it('leaves the range of the history alone', async () => {
    const storage = AppStorageInMemory();
    storage.setString('app_settings_insights_range', '12');
    const { result } = await createHook(storage);

    await act(async () => result.current.setPeriodCount(3));

    expect(storage.getString('app_settings_insights_range')).toBe('12');
  });

  it('throws when used outside a provider', async () => {
    await expect(renderHook(() => useProjectionChoices())).rejects.toThrow(
      'useProjectionChoices must be used within a ProjectionChoicesProvider'
    );
  });
});
