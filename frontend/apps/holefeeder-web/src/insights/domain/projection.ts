import { PeriodFlow, type RangeOption } from './overview';

export type Projection = {
  hasPlan: boolean;
  history: PeriodFlow[];
  series: PeriodFlow[];
  totalIncome: number;
  totalSpending: number;
  totalNet: number;
  ranges: RangeOption[];
};

type Raw = Record<string, unknown>;

const valid = (value: Raw): Projection => ({
  hasPlan: value.hasPlan as boolean,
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
