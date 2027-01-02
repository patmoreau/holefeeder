import { InsightsRange, Logger } from '@holefeeder/shared/core';
import React, { createContext, useEffect, useState } from 'react';
import { AppStorage } from '@/shared/persistence/app-storage';
import { ProjectionChoicesState } from '@/statistics/presentation/core/projection-choices-state';

const logger = Logger.create('ProjectionChoicesProvider');

const APP_SETTINGS_PROJECTION_PERIODS_KEY = 'app_settings_projection_periods';

export const ProjectionChoicesContext = createContext<ProjectionChoicesState | undefined>(undefined);

export const ProjectionChoicesProvider = ({ children, storage }: { children: React.ReactNode; storage: AppStorage }) => {
  const [periodCount, setPeriodCount] = useState<number>(() => InsightsRange.restore(storage.getString(APP_SETTINGS_PROJECTION_PERIODS_KEY)));

  useEffect(() => {
    try {
      storage.setString(APP_SETTINGS_PROJECTION_PERIODS_KEY, String(periodCount));
    } catch (error) {
      logger.error('Error persisting projection choices:', error);
    }
  }, [periodCount, storage]);

  return (
    <ProjectionChoicesContext.Provider value={{ periodCount, options: InsightsRange.options, setPeriodCount }}>
      {children}
    </ProjectionChoicesContext.Provider>
  );
};
