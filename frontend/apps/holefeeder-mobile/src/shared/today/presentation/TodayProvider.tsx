import { type DateOnly, today } from '@holefeeder/shared/core';
import { startOfTomorrow } from 'date-fns';
import React, { createContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';

export const TodayContext = createContext<DateOnly | undefined>(undefined);

export const TodayProvider = ({ children }: { children: React.ReactNode }) => {
  const [current, setCurrent] = useState(today);

  useEffect(() => {
    let midnight: ReturnType<typeof setTimeout>;
    const scheduleMidnight = () => {
      midnight = setTimeout(() => {
        setCurrent(today());
        scheduleMidnight();
      }, startOfTomorrow().getTime() - Date.now());
    };
    scheduleMidnight();

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setCurrent(today());
    });

    return () => {
      clearTimeout(midnight);
      subscription.remove();
    };
  }, []);

  return <TodayContext.Provider value={current}>{children}</TodayContext.Provider>;
};
