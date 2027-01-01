import { today } from '@holefeeder/shared/core';
import { useApiQuery } from '@/shared/api/use-api-query';
import { Projection, type ProjectionBaseline } from '../domain/projection';

export const useProjection = (baseline: ProjectionBaseline, periods: number) =>
  useApiQuery(`/api/v2/insights/projection?periods=${periods}&baseline=${baseline}&asOfDate=${today()}`, Projection.valid);
