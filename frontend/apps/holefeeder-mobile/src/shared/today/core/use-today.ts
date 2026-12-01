import { type DateOnly, today } from '@holefeeder/shared/core';
import { useContext } from 'react';
import { TodayContext } from '@/shared/today/presentation/TodayProvider';

export const useToday = (): DateOnly => useContext(TodayContext) ?? today();
