import { today } from '@holefeeder/shared/core';
import { useApiQuery } from '@/shared/api/use-api-query';
import { Projection } from '../domain/projection';

export const useProjection = (periods: number) =>
  useApiQuery(`/api/v2/insights/projection?periods=${periods}&asOfDate=${today()}`, Projection.valid);
