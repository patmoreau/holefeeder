import { type DateInterval, DateOnly, withDate } from '@holefeeder/shared/core';
import { differenceInCalendarDays } from 'date-fns';

export type BudgetPeriod = DateInterval & {
  elapsedShare: number;
  daysLeft: number;
};

const daysBetween = (from: DateOnly, to: DateOnly): number => differenceInCalendarDays(withDate(to).toDate(), withDate(from).toDate());

const of = (interval: DateInterval, asOf: DateOnly): BudgetPeriod => ({
  ...interval,
  elapsedShare: (daysBetween(interval.start, asOf) + 1) / (daysBetween(interval.start, interval.end) + 1),
  daysLeft: daysBetween(asOf, interval.end),
});

const contains = (interval: DateInterval, date: DateOnly): boolean => date >= interval.start && date <= interval.end;

export const BudgetPeriod = { of: of, contains: contains } as const;
