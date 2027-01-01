import { useContext } from 'react';
import { ProjectionChoicesState } from '@/statistics/presentation/core/projection-choices-state';
import { ProjectionChoicesContext } from '@/statistics/presentation/ProjectionChoicesProvider';

export function useProjectionChoices(): ProjectionChoicesState {
  const state = useContext(ProjectionChoicesContext);
  if (!state) {
    throw new Error('useProjectionChoices must be used within a ProjectionChoicesProvider');
  }
  return state;
}
