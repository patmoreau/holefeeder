import { InsightsRange } from '@holefeeder/shared/core';
import { ProjectionBaseline } from '../domain/projection';
import { useRememberedChoice } from './use-remembered-choice';

export const useProjectionChoices = () => {
  const baseline = useRememberedChoice('holefeeder.insights.projection.baseline', ProjectionBaseline.restore);
  const periods = useRememberedChoice('holefeeder.insights.projection.periods', InsightsRange.restore);

  return {
    baseline: baseline.choice,
    chooseBaseline: baseline.choose,
    periods: periods.choice,
    choosePeriods: periods.choose,
  };
};
