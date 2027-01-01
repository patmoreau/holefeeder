import { ProjectionBaseline } from '@/statistics/core/projection-baseline';

export type ProjectionChoicesState = {
  baseline: ProjectionBaseline;
  setBaseline: (value: ProjectionBaseline) => void;
  periodCount: number;
  options: number[];
  setPeriodCount: (value: number) => void;
};
