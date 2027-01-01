import { InsightsRange } from '@holefeeder/shared/core';
import { useRememberedChoice } from './use-remembered-choice';

export const useInsightsRange = () => {
  const { choice, choose } = useRememberedChoice('holefeeder.insights.periods', InsightsRange.restore);
  return { periods: choice, choose: choose };
};
