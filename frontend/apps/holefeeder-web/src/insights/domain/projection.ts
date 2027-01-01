import { type Period, PeriodFlow, type RangeOption } from './overview';

export const ProjectionBaselines = {
  average: 'average',
  lastPeriod: 'lastPeriod',
} as const;

export type ProjectionBaseline = (typeof ProjectionBaselines)[keyof typeof ProjectionBaselines];

export const ProjectionBaseline = {
  restore: (stored: string | null): ProjectionBaseline =>
    Object.values(ProjectionBaselines).find((baseline) => baseline === stored) ?? ProjectionBaselines.average,
};

export type Projection = {
  baselinePeriods: number;
  lastCompletedPeriod: Period;
  income: number;
  spending: number;
  net: number;
  history: PeriodFlow[];
  series: PeriodFlow[];
  totalIncome: number;
  totalSpending: number;
  totalNet: number;
  ranges: RangeOption[];
};

type Raw = Record<string, unknown>;

const valid = (value: Raw): Projection => ({
  baselinePeriods: value.baselinePeriods as number,
  lastCompletedPeriod: value.lastCompletedPeriod as Period,
  income: value.income as number,
  spending: value.spending as number,
  net: value.net as number,
  history: (value.history as Raw[]).map(PeriodFlow.valid),
  series: (value.series as Raw[]).map(PeriodFlow.valid),
  totalIncome: value.totalIncome as number,
  totalSpending: value.totalSpending as number,
  totalNet: value.totalNet as number,
  ranges: value.ranges as RangeOption[],
});

export const Projection = {
  valid: valid,
};
