import { CategoryTypes, DateIntervalTypes, DateOnly, Money } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { aSummaryData } from '@/summary/__tests__/summary-data-for-test';
import { SummaryData } from '@/summary/core/summary-data';
import { Projection } from './projection';
import { ProjectionBaselines } from './projection-baseline';

const d = (value: string) => DateOnly.valid(value);
const earn = (date: string, total: number) => aSummaryData({ type: CategoryTypes.gain, date: d(date), total: Money.valid(total) });
const spend = (date: string, total: number) => aSummaryData({ type: CategoryTypes.expense, date: d(date), total: Money.valid(total) });
const flow = (from: string, to: string, gains: number, expenses: number) => ({
  from: d(from),
  to: d(to),
  gains: Money.valid(gains),
  expenses: Money.valid(expenses),
});

describe('Projection', () => {
  const monthly = aSettings({ effectiveDate: d('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 });
  const today = d('2026-11-10');
  const average = (data: SummaryData[], count = 3) => Projection.of(data, monthly, today, count, ProjectionBaselines.average);
  const lastPeriod = (data: SummaryData[], count = 3) => Projection.of(data, monthly, today, count, ProjectionBaselines.lastPeriod);

  it('averages the last completed periods', () => {
    const projection = average([earn('2026-08-01', 3000), spend('2026-09-05', 1500), earn('2026-10-01', 3000), spend('2026-10-20', 3300)]);

    expect(projection.gains).toBe(2000);
    expect(projection.expenses).toBe(1600);
    expect(projection.baselinePeriods).toBe(3);
  });

  it('repeats the last completed period', () => {
    const projection = lastPeriod([earn('2026-09-01', 9000), earn('2026-10-01', 1000), spend('2026-10-02', 400.1)]);

    expect(projection.projected).toEqual([
      flow('2026-11-01', '2026-11-30', 1000, 400.1),
      flow('2026-12-01', '2026-12-31', 1000, 400.1),
      flow('2027-01-01', '2027-01-31', 1000, 400.1),
    ]);
    expect(projection.baselinePeriods).toBe(1);
    expect(projection.lastCompletedPeriod).toEqual({ from: d('2026-10-01'), to: d('2026-10-31') });
  });

  it('leaves the current period, the future and older periods out of the baseline', () => {
    const projection = average([earn('2026-07-31', 9000), earn('2026-08-01', 300), earn('2026-11-01', 9000), earn('2026-12-01', 9000)]);

    expect(projection.gains).toBe(100);
  });

  it.each([ProjectionBaselines.average, ProjectionBaselines.lastPeriod])('lists the completed periods oldest first with the %s', (baseline) => {
    const data = [earn('2026-08-01', 100), spend('2026-10-31', 40), spend('2026-11-01', 999)];

    expect(Projection.of(data, monthly, today, 3, baseline).history).toEqual([
      flow('2026-08-01', '2026-08-31', 100, 0),
      flow('2026-09-01', '2026-09-30', 0, 0),
      flow('2026-10-01', '2026-10-31', 0, 40),
    ]);
  });

  it('starts the history and the average at the first active period', () => {
    const projection = average([earn('2026-09-10', 100)], 6);

    expect(projection.history.map((period) => period.from)).toEqual(['2026-09-01', '2026-10-01']);
    expect(projection.baselinePeriods).toBe(2);
    expect(projection.gains).toBe(50);
    expect(projection.projected).toHaveLength(6);
  });

  it('rounds the average to cents, and totals the rounded amounts', () => {
    const projection = average([earn('2026-08-01', 100), spend('2026-08-02', 200)]);

    expect(projection.gains).toBe(33.33);
    expect(projection.expenses).toBe(66.67);
    expect(projection.totals).toEqual({ gains: 99.99, expenses: 200.01, net: -100.02 });
  });

  it.each([
    ['no data', []],
    ['only the current period', [earn('2026-11-02', 500)]],
  ])('has nothing to project from with %s', (_, data) => {
    const projection = average(data);

    expect(projection.baselinePeriods).toBe(0);
    expect(projection.history).toEqual([]);
  });

  it('follows two-week budgets', () => {
    const biweekly = aSettings({ effectiveDate: d('2026-01-04'), intervalType: DateIntervalTypes.weekly, frequency: 2 });

    const projection = Projection.of([earn('2026-10-26', 700)], biweekly, today, 3, ProjectionBaselines.lastPeriod);

    expect(projection.lastCompletedPeriod).toEqual({ from: d('2026-10-25'), to: d('2026-11-07') });
    expect(projection.projected.map(({ from, to }) => [from, to])).toEqual([
      ['2026-11-08', '2026-11-21'],
      ['2026-11-22', '2026-12-05'],
      ['2026-12-06', '2026-12-19'],
    ]);
  });
});
