import { type DateOnly, today } from '@holefeeder/shared/core';
import { useContext } from 'react';
import { RefreshTodayContext, TodayContext } from '@/shared/today/presentation/TodayProvider';

export const useToday = (): DateOnly => useContext(TodayContext) ?? today();

export const useRefreshToday = (): (() => void) => useContext(RefreshTodayContext);
