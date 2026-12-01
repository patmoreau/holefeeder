import { type AsyncResult, Result } from '@holefeeder/shared/core';
import { DefaultSettings } from '@holefeeder/shared/core';
import { useEffect, useMemo, useState } from 'react';
import { UpcomingFlow } from '@/flows/core/flows/upcoming-flow';
import { WatchUpcomingFlowsUseCase } from '@/flows/core/flows/watch-upcoming/watch-upcoming-flows-use-case';
import { useSettings } from '@/shared/presentation/core/use-settings';
import { useRepositories } from '@/shared/repositories/core/use-repositories';
import { useToday } from '@/shared/today/core/use-today';

export const useUpcomingFlows = (): AsyncResult<UpcomingFlow[]> => {
  const { flowRepository } = useRepositories();
  const settingsResult = useSettings();
  const [upcomingFlows, setUpcomingFlows] = useState<AsyncResult<UpcomingFlow[]>>(Result.loading());

  const settings = useMemo(() => (settingsResult.isSuccess ? settingsResult.value : DefaultSettings), [settingsResult]);

  const asOf = useToday();

  const useCase = useMemo(() => {
    if (settingsResult.isLoading) return null;

    return WatchUpcomingFlowsUseCase(settings, flowRepository, asOf);
  }, [flowRepository, settings, settingsResult.isLoading, asOf]);

  useEffect(() => {
    if (!useCase) {
      return;
    }

    const unsubscribe = useCase.watch(setUpcomingFlows);
    return () => unsubscribe();
  }, [useCase]);

  return upcomingFlows;
};
