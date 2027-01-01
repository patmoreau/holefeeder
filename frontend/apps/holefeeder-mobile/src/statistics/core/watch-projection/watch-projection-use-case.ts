import { type AsyncResult, DateOnly, Result, Settings } from '@holefeeder/shared/core';
import { SummaryData } from '@/summary/core/summary-data';
import { SummaryRepository } from '@/summary/core/summary-repository';
import { Projection } from '../projection';
import { ProjectionBaseline } from '../projection-baseline';

export const WatchProjectionUseCase = (
  settings: Settings,
  repository: SummaryRepository,
  asOf: DateOnly,
  count: number,
  baseline: ProjectionBaseline
) => {
  const watch = (onDataChange: (result: AsyncResult<Projection>) => void) =>
    repository.watch((result: AsyncResult<SummaryData[]>) => {
      if (result.isLoading || result.isFailure) {
        onDataChange(result);
        return;
      }

      onDataChange(Result.success(Projection.of(result.value, settings, asOf, count, baseline)));
    }, settings);

  return {
    watch: watch,
  };
};
