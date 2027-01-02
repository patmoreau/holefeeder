import { DateOnly } from '@holefeeder/shared/core';
import { BudgetPeriod } from './budget-period';

describe('BudgetPeriod', () => {
  const january = { start: DateOnly.valid('2027-01-01'), end: DateOnly.valid('2027-01-31') };

  it.each([
    ['the first day', '2027-01-01', 1 / 31, 30],
    ['the middle', '2027-01-18', 18 / 31, 13],
    ['the last day', '2027-01-31', 1, 0],
  ])('measures the time passed and left on %s', (_, asOf, elapsedShare, daysLeft) => {
    expect(BudgetPeriod.of(january, DateOnly.valid(asOf))).toEqual({ ...january, elapsedShare, daysLeft });
  });

  it('counts calendar days across a daylight saving change', () => {
    const march = { start: DateOnly.valid('2027-03-01'), end: DateOnly.valid('2027-03-31') };

    expect(BudgetPeriod.of(march, DateOnly.valid('2027-03-14')).daysLeft).toBe(17);
  });

  it('keeps a one-day period fully elapsed', () => {
    const day = DateOnly.valid('2027-01-05');

    expect(BudgetPeriod.of({ start: day, end: day }, day)).toEqual({ start: day, end: day, elapsedShare: 1, daysLeft: 0 });
  });

  it.each([
    ['its first day', '2027-01-01', true],
    ['its last day', '2027-01-31', true],
    ['the day before', '2026-12-31', false],
    ['the day after', '2027-02-01', false],
  ])('knows whether it contains %s', (_, date, expected) => {
    expect(BudgetPeriod.contains(january, DateOnly.valid(date))).toBe(expected);
  });
});
