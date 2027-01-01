import { type AsyncResult, DefaultSettings, Result } from '@holefeeder/shared/core';
import { useEffect, useMemo, useState } from 'react';
import { useSettings } from '@/shared/presentation/core/use-settings';
import { useRepositories } from '@/shared/repositories/core/use-repositories';
import { useToday } from '@/shared/today/core/use-today';
import { Projection } from '@/statistics/core/projection';
import { ProjectionBaseline } from '@/statistics/core/projection-baseline';
import { WatchProjectionUseCase } from '@/statistics/core/watch-projection/watch-projection-use-case';

export const useProjection = (count: number, baseline: ProjectionBaseline): AsyncResult<Projection> => {
  const { summaryRepository } = useRepositories();
  const settingsResult = useSettings();
  const [projection, setProjection] = useState<AsyncResult<Projection>>(Result.loading());

  const settings = useMemo(() => (settingsResult.isSuccess ? settingsResult.value : DefaultSettings), [settingsResult]);
  const asOf = useToday();

  const useCase = useMemo(
    () => WatchProjectionUseCase(settings, summaryRepository, asOf, count, baseline),
    [settings, summaryRepository, asOf, count, baseline]
  );

  useEffect(() => {
    const unsubscribe = useCase.watch(setProjection);
    return () => unsubscribe();
  }, [useCase]);

  return projection;
};
