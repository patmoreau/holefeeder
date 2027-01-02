import { InsightsRange } from '@holefeeder/shared/core';
import { useRememberedChoice } from './use-remembered-choice';

export const useProjectionRange = () => {
  const { choice, choose } = useRememberedChoice('holefeeder.insights.projection.periods', InsightsRange.restore);
  return { periods: choice, choose: choose };
};
