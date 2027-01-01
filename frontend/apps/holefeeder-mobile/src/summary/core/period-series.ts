import { CategoryTypes, DateIntervalType, DateOnly, Money, Settings } from '@holefeeder/shared/core';
import { SummaryData } from './summary-data';

export type PeriodTotals = {
  from: DateOnly;
  to: DateOnly;
  gains: Money;
  expenses: Money;
};

export type PeriodBounds = Pick<PeriodTotals, 'from' | 'to'>;

const periods = (settings: Settings, asOf: DateOnly, first: number, count: number): PeriodBounds[] => {
  const { effectiveDate, intervalType, frequency } = settings;
  const current = DateIntervalType.interval(effectiveDate, asOf, frequency, intervalType);

  return Array.from({ length: Math.max(0, count) }, (_, index) => {
    const from = DateIntervalType.addIteration(current.from, (first + index) * frequency, intervalType);
    return DateIntervalType.interval(effectiveDate, from, frequency, intervalType);
  });
};

const totalCents = (data: SummaryData[], type: string, from: DateOnly, to: DateOnly) =>
  data.filter((item) => item.type === type && item.date >= from && item.date <= to).reduce((sum, item) => sum + Money.toCents(item.total), 0);

const of = (data: SummaryData[], settings: Settings, asOf: DateOnly, count: number): PeriodTotals[] =>
  periods(settings, asOf, 1 - count, count).map(({ from, to }) => ({
    from,
    to,
    gains: Money.fromCents(totalCents(data, CategoryTypes.gain, from, to)),
    expenses: Money.fromCents(totalCents(data, CategoryTypes.expense, from, to)),
  }));

export type SeriesTotals = {
  gains: Money;
  expenses: Money;
  net: number;
};

const totals = (series: PeriodTotals[]): SeriesTotals => {
  const gainsCents = series.reduce((sum, period) => sum + Money.toCents(period.gains), 0);
  const expensesCents = series.reduce((sum, period) => sum + Money.toCents(period.expenses), 0);

  return { gains: Money.fromCents(gainsCents), expenses: Money.fromCents(expensesCents), net: (gainsCents - expensesCents) / 100 };
};

const surplusCount = (series: PeriodTotals[]): number =>
  series.filter((period) => Money.toCents(period.gains) > Money.toCents(period.expenses)).length;

export const PeriodSeries = {
  of: of,
  periods: periods,
  totals: totals,
  surplusCount: surplusCount,
};
