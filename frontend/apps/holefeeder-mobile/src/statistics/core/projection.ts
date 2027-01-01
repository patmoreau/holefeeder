import { DateOnly, Money, Settings } from '@holefeeder/shared/core';
import { PeriodBounds, PeriodSeries, PeriodTotals, SeriesTotals } from '@/summary/core/period-series';
import { SummaryData } from '@/summary/core/summary-data';
import { ProjectionBaseline, ProjectionBaselines } from './projection-baseline';

export type Projection = {
  baselinePeriods: number;
  lastCompletedPeriod: PeriodBounds;
  gains: Money;
  expenses: Money;
  history: PeriodTotals[];
  projected: PeriodTotals[];
  totals: SeriesTotals;
};

const average = (amounts: Money[]): Money =>
  Money.fromCents(Math.round(amounts.reduce((sum, amount) => sum + Money.toCents(amount), 0) / Math.max(1, amounts.length)));

const of = (data: SummaryData[], settings: Settings, asOf: DateOnly, count: number, baseline: ProjectionBaseline): Projection => {
  const completed = PeriodSeries.of(data, settings, asOf, count + 1).slice(0, -1);
  const history = completed.filter((period) => data.some((item) => item.date <= period.to));
  const basis = baseline === ProjectionBaselines.lastPeriod ? history.slice(-1) : history;
  const gains = average(basis.map((period) => period.gains));
  const expenses = average(basis.map((period) => period.expenses));
  const projected = PeriodSeries.periods(settings, asOf, 0, count).map((period) => ({ ...period, gains, expenses }));
  const [lastCompletedPeriod] = PeriodSeries.periods(settings, asOf, -1, 1);

  return {
    baselinePeriods: basis.length,
    lastCompletedPeriod,
    gains,
    expenses,
    history,
    projected,
    totals: PeriodSeries.totals(projected),
  };
};

export const Projection = {
  of: of,
};
