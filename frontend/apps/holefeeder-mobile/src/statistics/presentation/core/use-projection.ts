import { type AsyncResult, DefaultSettings, Result } from '@holefeeder/shared/core';
import { useEffect, useMemo, useState } from 'react';
import { useSettings } from '@/shared/presentation/core/use-settings';
import { useRepositories } from '@/shared/repositories/core/use-repositories';
import { useToday } from '@/shared/today/core/use-today';
import { Projection } from '@/statistics/core/projection';
import { WatchProjectionUseCase } from '@/statistics/core/watch-projection/watch-projection-use-case';

export const useProjection = (count: number): AsyncResult<Projection> => {
  const { insightsRepository, flowRepository } = useRepositories();
  const settingsResult = useSettings();
  const [projection, setProjection] = useState<AsyncResult<Projection>>(Result.loading());

  const settings = useMemo(() => (settingsResult.isSuccess ? settingsResult.value : DefaultSettings), [settingsResult]);
  const asOf = useToday();

  const useCase = useMemo(
    () => WatchProjectionUseCase(settings, insightsRepository, flowRepository, asOf, count),
    [settings, insightsRepository, flowRepository, asOf, count]
  );

  useEffect(() => {
    const unsubscribe = useCase.watch(setProjection);
    return () => unsubscribe();
  }, [useCase]);

  return projection;
};
