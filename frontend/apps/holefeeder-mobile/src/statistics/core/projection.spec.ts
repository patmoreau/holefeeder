import { CategoryTypes, DateIntervalTypes, DateOnly, Money } from '@holefeeder/shared/core';
import { anId, aSettings } from '@holefeeder/shared/testkit';
import { aCashflowVariation } from '@/flows/core/flows/__tests__/cashflow-variation-for-test';
import { CashflowVariation } from '@/flows/core/flows/cashflow-variation';
import { CategoryDayTotal } from './category-day-total';
import { Projection } from './projection';

const d = (value: string) => DateOnly.valid(value);
type Category = Omit<CategoryDayTotal, 'date' | 'total'>;

const expense = (budget = 0): Category => ({ categoryId: anId(), categoryType: CategoryTypes.expense, budgetAmount: Money.valid(budget) });
const income = (budget = 0): Category => ({ categoryId: anId(), categoryType: CategoryTypes.gain, budgetAmount: Money.valid(budget) });
const unused = (category: Category): CategoryDayTotal => ({ ...category, date: undefined, total: Money.ZERO });
const on = (category: Category, date: string, total: number): CategoryDayTotal => ({ ...category, date: d(date), total: Money.valid(total) });

const due = (category: Category, date: string, amount: number, overrides: Partial<CashflowVariation> = {}) =>
  aCashflowVariation({
    categoryId: category.categoryId,
    categoryType: category.categoryType,
    effectiveDate: d(date),
    amount: Money.valid(amount),
    intervalType: DateIntervalTypes.monthly,
    frequency: 1,
    lastPaidDate: undefined,
    lastCashflowDate: undefined,
    ...overrides,
  });
const once = { intervalType: DateIntervalTypes.oneTime };
const paid = (date: string) => ({ lastPaidDate: d(date), lastCashflowDate: d(date) });

const flow = (from: string, to: string, gains: number, expenses: number) => ({
  from: d(from),
  to: d(to),
  gains: Money.valid(gains),
  expenses: Money.valid(expenses),
});

describe('Projection', () => {
  const monthly = aSettings({ effectiveDate: d('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 });
  const today = d('2026-11-15');
  const project = (totals: CategoryDayTotal[], schedules: CashflowVariation[] = [], count = 3) =>
    Projection.of(totals, schedules, monthly, today, count);
  const expensesOf = (projection: Projection) => projection.projected.map((period) => period.expenses);
  const gainsOf = (projection: Projection) => projection.projected.map((period) => period.gains);

  it('projects the budget of each category', () => {
    expect(expensesOf(project([unused(expense(450.5)), unused(expense(250))]))).toEqual([700.5, 700.5, 700.5]);
  });

  it.each([
    [80, 250],
    [250, 250],
    [250.01, 250.01],
  ])('counts a bill of %s inside a budget of 250', (bill, expected) => {
    const restaurants = expense(250);

    expect(expensesOf(project([unused(restaurants)], [due(restaurants, '2026-11-20', bill)]))).toEqual([expected, expected, expected]);
  });

  it('projects the bills alone when the category has no budget', () => {
    const housing = expense();

    expect(expensesOf(project([unused(housing), unused(expense())], [due(housing, '2026-11-20', 1450)]))).toEqual([1450, 1450, 1450]);
  });

  it('raises only the period of a yearly bill', () => {
    const insurance = expense(100);
    const bill = due(insurance, '2025-12-10', 1200, { intervalType: DateIntervalTypes.yearly, ...paid('2025-12-10') });

    expect(expensesOf(project([unused(insurance)], [bill]))).toEqual([100, 1200, 100]);
  });

  it('does not let a category under its budget pay for another', () => {
    const housing = expense(1000);

    expect(expensesOf(project([unused(housing), unused(expense(500))], [due(housing, '2026-11-20', 1450)]))).toEqual([1950, 1950, 1950]);
  });

  it('projects the recurring income, whatever its budget', () => {
    const salary = income(9000);
    const pay = due(salary, '2026-11-19', 1500, { intervalType: DateIntervalTypes.weekly, frequency: 2 });

    expect(gainsOf(project([unused(salary)], [pay]))).toEqual([1500, 4500, 3000]);
  });

  it.each([
    ['2026-11-30', [75, 0, 0]],
    ['2026-12-01', [0, 75, 0]],
    ['2026-12-31', [0, 75, 0]],
    ['2027-01-31', [0, 0, 75]],
    ['2027-02-01', [0, 0, 0]],
  ])('puts a one-time bill due on %s in its period', (date, expected) => {
    const car = expense();

    expect(expensesOf(project([unused(car)], [due(car, date, 75, once)]))).toEqual(expected);
  });

  it('counts overdue bills in the current period only', () => {
    const phone = expense();

    expect(expensesOf(project([unused(phone)], [due(phone, '2026-10-20', 60)]))).toEqual([120, 60, 60]);
  });

  it('counts a bill once when it is paid', () => {
    const housing = expense();

    expect(expensesOf(project([on(housing, '2026-11-01', 1450)], [due(housing, '2026-11-01', 1450, paid('2026-11-01'))]))).toEqual([
      1450, 1450, 1450,
    ]);
  });

  it.each([
    [100, 250],
    [170, 250],
    [200, 280],
  ])('adds the %s spent to the bills of the current period', (spent, expected) => {
    const restaurants = expense(250);
    const totals = [on(restaurants, '2026-11-03', spent / 2), on(restaurants, '2026-11-04', spent / 2)];

    expect(expensesOf(project(totals, [due(restaurants, '2026-11-20', 80)]))).toEqual([expected, 250, 250]);
  });

  it('adds what is received to the income still due', () => {
    const salary = income();
    const rent = income();
    const schedules = [due(salary, '2026-11-01', 2000, paid('2026-11-01')), due(rent, '2026-11-28', 600)];

    expect(gainsOf(project([on(salary, '2026-11-01', 2100), unused(rent)], schedules))).toEqual([2700, 2600, 2600]);
  });

  it('leaves out the transfers, whose category is not listed', () => {
    expect(expensesOf(project([], [due(expense(), '2026-11-20', 900)]))).toEqual([0, 0, 0]);
  });

  it('never projects the past', () => {
    const projection = project([on(expense(), '2026-10-31', 999), on(income(), '2026-10-31', 999)]);

    expect(projection.totals).toEqual({ gains: 0, expenses: 0, net: 0 });
  });

  it('starts at the current period and totals the periods', () => {
    const salary = income();
    const insurance = expense(100.1);
    const schedules = [due(salary, '2026-11-20', 1000), due(insurance, '2026-12-05', 1200, once)];

    const projection = project([unused(salary), unused(insurance)], schedules);

    expect(projection.projected).toEqual([
      flow('2026-11-01', '2026-11-30', 1000, 100.1),
      flow('2026-12-01', '2026-12-31', 1000, 1200),
      flow('2027-01-01', '2027-01-31', 1000, 100.1),
    ]);
    expect(projection.totals).toEqual({ gains: 3000, expenses: 1400.2, net: 1599.8 });
  });

  it.each([3, 6, 12])('projects %s periods', (count) => {
    const projection = project([unused(expense(100))], [], count);

    expect(projection.projected).toHaveLength(count);
    expect(projection.totals.expenses).toBe(100 * count);
  });

  it('lists the completed periods oldest first with their real amounts', () => {
    const salary = income();
    const food = expense(300);
    const totals = [on(salary, '2026-07-31', 5000), on(salary, '2026-08-01', 100), on(food, '2026-10-31', 40), on(food, '2026-11-01', 999)];

    expect(project(totals).history).toEqual([
      flow('2026-08-01', '2026-08-31', 100, 0),
      flow('2026-09-01', '2026-09-30', 0, 0),
      flow('2026-10-01', '2026-10-31', 0, 40),
    ]);
  });

  it('starts the history at the first active period', () => {
    expect(project([on(income(), '2026-09-10', 100)], [], 6).history.map((period) => period.from)).toEqual(['2026-09-01', '2026-10-01']);
  });

  describe('having a plan', () => {
    it('needs only a budget', () => {
      expect(project([unused(expense(0.01))]).hasPlan).toBe(true);
    });

    it.each([
      ['2027-01-31', true],
      ['2027-02-01', false],
    ])('with income due on %s: %s', (date, expected) => {
      const bonus = income();

      expect(project([unused(bonus)], [due(bonus, date, 500, once)]).hasPlan).toBe(expected);
    });

    it('is not met by past and current transactions, nor by the budget of an income', () => {
      expect(project([on(expense(), '2026-10-02', 80), on(income(3000), '2026-11-02', 3000)]).hasPlan).toBe(false);
    });
  });

  it('follows two-week budgets', () => {
    const biweekly = aSettings({ effectiveDate: d('2026-01-04'), intervalType: DateIntervalTypes.weekly, frequency: 2 });
    const car = expense();

    const projection = Projection.of([unused(car)], [due(car, '2026-12-05', 30, once)], biweekly, today, 3);

    expect(projection.projected).toEqual([
      flow('2026-11-08', '2026-11-21', 0, 0),
      flow('2026-11-22', '2026-12-05', 0, 30),
      flow('2026-12-06', '2026-12-19', 0, 0),
    ]);
  });
});
