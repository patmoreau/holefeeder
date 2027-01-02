import { type AsyncResult, CategoryTypes, DateOnly, Money } from '@holefeeder/shared/core';
import { waitFor } from '@testing-library/react-native';
import { CategoryAmounts } from '@/category-budgets/core/category-amounts';
import { aCategory } from '@/flows/core/categories/__tests__/category-for-test';
import { aTransaction } from '@/flows/core/flows/__tests__/transaction-for-test';
import { System } from '@/shared/core/system';
import { DatabaseForTest, setupDatabaseForTest } from '@/shared/persistence/__tests__/database-for-test';
import { CategoryBudgetsRepositoryInPowersync } from './category-budgets-repository-in-powersync';

describe('CategoryBudgetsRepositoryInPowersync', () => {
  const period = { start: DateOnly.valid('2027-01-15'), end: DateOnly.valid('2027-02-14') };
  let db: DatabaseForTest;

  beforeEach(async () => {
    db = await setupDatabaseForTest();
  });

  afterEach(async () => {
    await db.cleanupTestDb();
  });

  const watch = async () => {
    let latest: AsyncResult<CategoryAmounts[]> | undefined;
    const unsubscribe = CategoryBudgetsRepositoryInPowersync(db).watchBudgetedCategories((result) => (latest = result), period);
    await waitFor(() => expect(latest?.isLoading).toBe(false));
    unsubscribe();
    return latest;
  };

  const aBudgeted = (overrides = {}) =>
    aCategory({ name: 'Groceries', type: CategoryTypes.expense, budgetAmount: Money.valid(650), ...overrides }).store(db);

  it('adds up the spending from the first to the last day of the period', async () => {
    const groceries = await aBudgeted();
    for (const [date, amount] of [
      ['2027-01-14', 1000],
      ['2027-01-15', 10.25],
      ['2027-02-14', 20.5],
      ['2027-02-15', 2000],
    ] as const) {
      await aTransaction({ categoryId: groceries.id, amount: Money.valid(amount), date: DateOnly.valid(date) }).store(db);
    }

    expect(await watch()).toBeSuccessWithValue([
      { categoryId: groceries.id, categoryName: 'Groceries', color: groceries.color, budgetAmount: 650, spentAmount: 30.75 },
    ]);
  });

  it('keeps a budgeted category without spending', async () => {
    const groceries = await aBudgeted();

    expect(await watch()).toBeSuccessWithValue([
      { categoryId: groceries.id, categoryName: 'Groceries', color: groceries.color, budgetAmount: 650, spentAmount: 0 },
    ]);
  });

  it('leaves out categories with a budget of 0.00, income and system categories', async () => {
    await aBudgeted({ budgetAmount: Money.ZERO });
    await aBudgeted({ type: CategoryTypes.gain });
    await aBudgeted({ system: true as System });

    expect(await watch()).toBeSuccessWithValue([]);
  });
});
