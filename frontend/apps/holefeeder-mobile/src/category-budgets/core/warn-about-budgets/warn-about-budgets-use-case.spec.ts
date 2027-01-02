import { DateOnly, Money } from '@holefeeder/shared/core';
import { BudgetWarningSenderInMemory } from '../../__tests__/budget-warning-sender-in-memory';
import { aCategoryAmounts } from '../../__tests__/category-amounts-for-test';
import { SentBudgetWarningsRepositoryInMemory } from '../../__tests__/sent-budget-warnings-repository-in-memory';
import { BudgetPeriod } from '../budget-period';
import { CategoryBudget } from '../category-budget';
import { BudgetWarningSenderErrors } from './budget-warning-sender';
import { SentBudgetWarningsErrors } from './sent-budget-warnings-repository';
import { WarnAboutBudgetsUseCase } from './warn-about-budgets-use-case';

const january = BudgetPeriod.of({ start: DateOnly.valid('2027-01-01'), end: DateOnly.valid('2027-01-31') }, DateOnly.valid('2027-01-10'));
const february = BudgetPeriod.of({ start: DateOnly.valid('2027-02-01'), end: DateOnly.valid('2027-02-28') }, DateOnly.valid('2027-02-03'));
const restaurants = aCategoryAmounts({ categoryName: 'Restaurants', budgetAmount: Money.valid(250) });
const leisure = aCategoryAmounts({ categoryName: 'Loisirs', budgetAmount: Money.valid(100) });

const spent = (category: typeof restaurants, amount: number, upcoming = 0) =>
  CategoryBudget.of({ ...category, spentAmount: Money.valid(amount) }, Money.valid(upcoming), january.elapsedShare);

describe('WarnAboutBudgetsUseCase', () => {
  let sender: BudgetWarningSenderInMemory;
  let repository: SentBudgetWarningsRepositoryInMemory;

  beforeEach(() => {
    sender = BudgetWarningSenderInMemory();
    repository = SentBudgetWarningsRepositoryInMemory();
  });

  const warn = (budgets: CategoryBudget[], period = january) => WarnAboutBudgetsUseCase(sender, repository).execute({ period, budgets });

  it('sends nothing while budgets are on track', async () => {
    expect(await warn([spent(restaurants, 199.99)])).toBeSuccessWithValue(undefined);

    expect(sender.sent()).toEqual([]);
  });

  it.each([
    ['close to its budget', spent(restaurants, 200), 'watch'],
    ['at its budget', spent(restaurants, 250), 'watch'],
    ['going over with its bills', spent(restaurants, 200, 60), 'watch'],
    ['over its budget', spent(restaurants, 250.01), 'over'],
  ])('warns about a category %s', async (_, budget, level) => {
    await warn([budget]);

    expect(sender.sent()).toEqual([{ category: 'Restaurants', level }]);
  });

  it('sends each level once per period, even after a restart', async () => {
    await warn([spent(restaurants, 210)]);
    await warn([spent(restaurants, 230)]);
    await warn([spent(restaurants, 260)]);
    await warn([spent(restaurants, 270)]);

    expect(sender.sent()).toEqual([
      { category: 'Restaurants', level: 'watch' },
      { category: 'Restaurants', level: 'over' },
    ]);
  });

  it('does not go back to a lower level after the budget was exceeded', async () => {
    await warn([spent(restaurants, 260)]);
    await warn([spent(restaurants, 230)]);

    expect(sender.sent()).toEqual([{ category: 'Restaurants', level: 'over' }]);
  });

  it('warns about each category on its own', async () => {
    await warn([spent(restaurants, 210), spent(leisure, 10)]);
    await warn([spent(restaurants, 210), spent(leisure, 140)]);

    expect(sender.sent()).toEqual([
      { category: 'Restaurants', level: 'watch' },
      { category: 'Loisirs', level: 'over' },
    ]);
  });

  it('warns again in a new period', async () => {
    await warn([spent(restaurants, 210)]);
    await warn([spent(restaurants, 210)], february);

    expect(sender.sent()).toHaveLength(2);
  });

  it('sends once when budgets change while a warning is being sent', async () => {
    await Promise.all([warn([spent(restaurants, 210)]), warn([spent(restaurants, 211)])]);

    expect(sender.sent()).toHaveLength(1);
  });

  it('tries again later when a warning could not be sent', async () => {
    sender.isFailing(true);
    expect(await warn([spent(restaurants, 210)])).toBeFailureWithErrors([BudgetWarningSenderErrors.sendFailed]);

    sender.isFailing(false);
    await warn([spent(restaurants, 210)]);

    expect(sender.sent()).toHaveLength(1);
  });

  it('sends nothing when it cannot tell what was sent', async () => {
    repository.isFailing();

    expect(await warn([spent(restaurants, 210)])).toBeFailureWithErrors([SentBudgetWarningsErrors.unreadable]);
    expect(sender.sent()).toEqual([]);
  });
});
