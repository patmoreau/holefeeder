import { CategoryType, CategoryTypes, DateOnly, Id, Money, Settings } from '@holefeeder/shared/core';
import { CashflowVariation } from '@/flows/core/flows/cashflow-variation';
import { PeriodBounds, PeriodSeries, PeriodTotals, SeriesTotals } from '@/summary/core/period-series';
import { CategoryDayTotal } from './category-day-total';

export type Projection = {
  hasPlan: boolean;
  history: PeriodTotals[];
  projected: PeriodTotals[];
  totals: SeriesTotals;
};

type DayAmount = { date: DateOnly; cents: number };

type PlannedCategory = { type: CategoryType; budgetCents: number; recorded: DayAmount[]; due: DayAmount[] };

const categoriesOf = (dayTotals: CategoryDayTotal[], schedules: CashflowVariation[], first: PeriodBounds, to: DateOnly): PlannedCategory[] => {
  const dueDate = (date: DateOnly) => (date < first.from ? first.from : date);

  const itemsByCategory = new Map<Id, CategoryDayTotal[]>();
  dayTotals.forEach((item) => {
    const items = itemsByCategory.get(item.categoryId);
    if (items) items.push(item);
    else itemsByCategory.set(item.categoryId, [item]);
  });

  return [...itemsByCategory].map(([categoryId, items]) => ({
    type: items[0].categoryType,
    budgetCents: items[0].categoryType === CategoryTypes.expense ? Money.toCents(items[0].budgetAmount) : 0,
    recorded: items.flatMap(({ date, total }) => (date ? [{ date, cents: Money.toCents(total) }] : [])),
    due: schedules
      .filter((schedule) => schedule.categoryId === categoryId)
      .flatMap((schedule) =>
        CashflowVariation.forVariation(schedule)
          .getUpcomingDates(to)
          .map((date) => ({ date: dueDate(date), cents: Money.toCents(schedule.amount) }))
      ),
  }));
};

const plannedWithin = (categories: PlannedCategory[], type: CategoryType, { from, to }: PeriodBounds): Money => {
  const centsOf = ({ budgetCents, recorded, due }: PlannedCategory) =>
    Math.max(
      budgetCents,
      [...recorded, ...due].filter(({ date }) => date >= from && date <= to).reduce((sum, { cents }) => sum + cents, 0)
    );

  return Money.fromCents(categories.filter((category) => category.type === type).reduce((sum, category) => sum + centsOf(category), 0));
};

const historyOf = (dayTotals: CategoryDayTotal[], settings: Settings, asOf: DateOnly, count: number): PeriodTotals[] => {
  const activity = dayTotals.flatMap(({ categoryType, date, total }) => (date ? [{ type: categoryType, date, total }] : []));

  return PeriodSeries.of(activity, settings, asOf, count + 1)
    .slice(0, -1)
    .filter((period) => activity.some((item) => item.date <= period.to));
};

const of = (dayTotals: CategoryDayTotal[], schedules: CashflowVariation[], settings: Settings, asOf: DateOnly, count: number): Projection => {
  const periods = PeriodSeries.periods(settings, asOf, 0, count);
  const categories = categoriesOf(dayTotals, schedules, periods[0], periods[periods.length - 1].to);
  const projected = periods.map((period) => ({
    ...period,
    gains: plannedWithin(categories, CategoryTypes.gain, period),
    expenses: plannedWithin(categories, CategoryTypes.expense, period),
  }));

  return {
    hasPlan: categories.some(({ budgetCents, due }) => budgetCents > 0 || due.length > 0),
    history: historyOf(dayTotals, settings, asOf, count),
    projected,
    totals: PeriodSeries.totals(projected),
  };
};

export const Projection = {
  of: of,
};
