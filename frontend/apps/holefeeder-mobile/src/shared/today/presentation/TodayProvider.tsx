import { type DateOnly, today } from '@holefeeder/shared/core';
import { startOfTomorrow } from 'date-fns';
import React, { createContext, useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

export const TodayContext = createContext<DateOnly | undefined>(undefined);
export const RefreshTodayContext = createContext<() => void>(() => {});

export const TodayProvider = ({ children }: { children: React.ReactNode }) => {
  const [current, setCurrent] = useState(today);
  const refresh = useCallback(() => setCurrent(today()), []);

  useEffect(() => {
    let midnight: ReturnType<typeof setTimeout>;
    const scheduleMidnight = () => {
      midnight = setTimeout(() => {
        refresh();
        scheduleMidnight();
      }, startOfTomorrow().getTime() - Date.now());
    };
    scheduleMidnight();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });

    return () => {
      clearTimeout(midnight);
      subscription.remove();
    };
  }, [refresh]);

  return (
    <RefreshTodayContext.Provider value={refresh}>
      <TodayContext.Provider value={current}>{children}</TodayContext.Provider>
    </RefreshTodayContext.Provider>
  );
};
