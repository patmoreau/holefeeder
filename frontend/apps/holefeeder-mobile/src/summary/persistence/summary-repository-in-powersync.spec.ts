import { type AsyncResult, DateIntervalTypes, DateOnly, Money, Settings, today, withDate } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { waitFor } from '@testing-library/react-native';
import { startOfMonth } from 'date-fns';
import { anAccount } from '@/accounts/core/__tests__/account-for-test';
import { aCategory } from '@/flows/core/categories/__tests__/category-for-test';
import { aTransaction } from '@/flows/core/flows/__tests__/transaction-for-test';
import { System } from '@/shared/core/system';
import { DatabaseForTest, setupDatabaseForTest } from '@/shared/persistence/__tests__/database-for-test';
import { PeriodSeries } from '@/summary/core/period-series';
import { SummaryData } from '@/summary/core/summary-data';
import { SummaryRepositoryInPowersync } from './summary-repository-in-powersync';

describe('SummaryRepositoryInPowersync', () => {
  let db: DatabaseForTest;
  const asOfDate = withDate(startOfMonth(today())).toDateOnly();
  const middleOfMonthDate = withDate(asOfDate).addDays(10).toDateOnly();
  const previousMonthDate = withDate(asOfDate).addMonths(-1).toDateOnly();
  const oldestMonthDate = withDate(asOfDate).addMonths(-2).toDateOnly();
  const settings = aSettings({
    intervalType: DateIntervalTypes.daily,
    frequency: 1,
  });

  beforeEach(async () => {
    db = await setupDatabaseForTest();
  });

  afterEach(async () => {
    await db.cleanupTestDb();
  });

  describe('watch', () => {
    it('retrieves summary data', async () => {
      const creditCardAccount = await anAccount({ type: 'creditCard' }).store(db);
      const checkingAccount = await anAccount({ type: 'checking' }).store(db);
      const purchaseCategory = await aCategory({ name: 'purchase', type: 'expense' }).store(db);
      const foodCategory = await aCategory({ name: 'food and drink', type: 'expense' }).store(db);
      const transferOutCategory = await aCategory({ name: 'transfer out', type: 'expense', system: true as System }).store(db);
      const transferInCategory = await aCategory({ name: 'transfer in', type: 'gain', system: true as System }).store(db);
      const incomeCategory = await aCategory({ name: 'income', type: 'gain' }).store(db);
      await aTransaction({
        date: asOfDate,
        accountId: creditCardAccount.id,
        categoryId: purchaseCategory.id,
        amount: Money.valid(500.5),
      }).store(db);
      await aTransaction({
        date: oldestMonthDate,
        accountId: creditCardAccount.id,
        categoryId: foodCategory.id,
        amount: Money.valid(100.1),
      }).store(db);
      await aTransaction({
        date: previousMonthDate,
        accountId: creditCardAccount.id,
        categoryId: foodCategory.id,
        amount: Money.valid(200.2),
      }).store(db);
      await aTransaction({
        date: asOfDate,
        accountId: creditCardAccount.id,
        categoryId: foodCategory.id,
        amount: Money.valid(300.3),
      }).store(db);
      await aTransaction({
        date: asOfDate,
        accountId: creditCardAccount.id,
        categoryId: transferOutCategory.id,
        amount: Money.valid(800.8),
      }).store(db);
      await aTransaction({
        date: middleOfMonthDate,
        accountId: checkingAccount.id,
        categoryId: foodCategory.id,
        amount: Money.valid(400.4),
      }).store(db);
      await aTransaction({
        date: oldestMonthDate,
        accountId: checkingAccount.id,
        categoryId: incomeCategory.id,
        amount: Money.valid(1000.1),
      }).store(db);
      await aTransaction({
        date: previousMonthDate,
        accountId: checkingAccount.id,
        categoryId: incomeCategory.id,
        amount: Money.valid(2000.2),
      }).store(db);
      await aTransaction({
        date: asOfDate,
        accountId: checkingAccount.id,
        categoryId: incomeCategory.id,
        amount: Money.valid(3000.3),
      }).store(db);
      await aTransaction({
        date: asOfDate,
        accountId: checkingAccount.id,
        categoryId: transferInCategory.id,
        amount: Money.valid(7000.7),
      }).store(db);

      const repo = SummaryRepositoryInPowersync(db);

      let result: AsyncResult<unknown> | undefined;
      const unsubscribe = repo.watch((data) => {
        result = data;
      }, settings);

      await waitFor(() => {
        expect(result).toBeDefined();
      });

      expect(result).toBeSuccessWithValue([
        {
          type: 'expense',
          date: oldestMonthDate,
          total: Money.valid(100.1),
        },
        {
          type: 'expense',
          date: previousMonthDate,
          total: Money.valid(200.2),
        },
        {
          type: 'expense',
          date: asOfDate,
          total: Money.valid(800.8),
        },
        {
          type: 'expense',
          date: middleOfMonthDate,
          total: Money.valid(400.4),
        },
        {
          type: 'gain',
          date: oldestMonthDate,
          total: Money.valid(1000.1),
        },
        {
          type: 'gain',
          date: previousMonthDate,
          total: Money.valid(2000.2),
        },
        {
          type: 'gain',
          date: asOfDate,
          total: Money.valid(3000.3),
        },
      ]);

      unsubscribe();
    });

    it('returns empty list when no transactions exist', async () => {
      const repo = SummaryRepositoryInPowersync(db);

      let result: AsyncResult<unknown> | undefined;
      const unsubscribe = repo.watch((data) => {
        result = data;
      }, settings);

      await waitFor(() => {
        expect(result).toBeDefined();
      });

      expect(result).toBeSuccessWithValue([]);

      unsubscribe();
    });

    describe('split by budget period', () => {
      const d = (value: string) => DateOnly.valid(value);

      const expensesByPeriod = async (settings: Settings, asOf: string, count: number, spent: [string, number][]) => {
        const account = await anAccount({ type: 'checking' }).store(db);
        const category = await aCategory({ name: 'food', type: 'expense' }).store(db);
        for (const [date, amount] of spent) {
          await aTransaction({ date: d(date), accountId: account.id, categoryId: category.id, amount: Money.valid(amount) }).store(db);
        }

        let result: AsyncResult<SummaryData[]> | undefined;
        const unsubscribe = SummaryRepositoryInPowersync(db).watch((data) => {
          result = data;
        }, settings);
        await waitFor(() => expect(result?.isSuccess).toBe(true));
        unsubscribe();

        const data = result!.isSuccess ? result!.value : [];
        return PeriodSeries.of(data, settings, d(asOf), count).map(({ from, to, expenses }) => [from, to, expenses]);
      };

      it('keeps both sides of a period start that falls in the middle of a month apart', async () => {
        const fromThe15th = aSettings({ effectiveDate: d('2026-01-15'), intervalType: DateIntervalTypes.monthly, frequency: 1 });

        const periods = await expensesByPeriod(fromThe15th, '2026-10-20', 2, [
          ['2026-10-03', 100],
          ['2026-10-14', 20],
          ['2026-10-15', 3],
          ['2026-10-20', 0.4],
        ]);

        expect(periods).toEqual([
          ['2026-09-15', '2026-10-14', 120],
          ['2026-10-15', '2026-11-14', 3.4],
        ]);
      });

      it('keeps the two-week periods around the budget start apart', async () => {
        const biweekly = aSettings({ effectiveDate: d('2026-10-09'), intervalType: DateIntervalTypes.weekly, frequency: 2 });

        const periods = await expensesByPeriod(biweekly, '2026-10-10', 2, [
          ['2026-10-01', 100],
          ['2026-10-10', 3],
        ]);

        expect(periods).toEqual([
          ['2026-09-25', '2026-10-08', 100],
          ['2026-10-09', '2026-10-22', 3],
        ]);
      });

      it('keeps the quarters around the budget start apart', async () => {
        const quarterly = aSettings({ effectiveDate: d('2026-10-01'), intervalType: DateIntervalTypes.monthly, frequency: 3 });

        const periods = await expensesByPeriod(quarterly, '2026-10-10', 2, [
          ['2026-09-05', 100],
          ['2026-10-10', 3],
        ]);

        expect(periods).toEqual([
          ['2026-07-01', '2026-09-30', 100],
          ['2026-10-01', '2026-12-31', 3],
        ]);
      });

      it('adds up a budget that starts on the first of the month', async () => {
        const monthly = aSettings({ effectiveDate: d('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 });

        const periods = await expensesByPeriod(monthly, '2026-10-20', 2, [
          ['2026-09-30', 100],
          ['2026-10-01', 3],
          ['2026-10-31', 0.4],
        ]);

        expect(periods).toEqual([
          ['2026-09-01', '2026-09-30', 100],
          ['2026-10-01', '2026-10-31', 3.4],
        ]);
      });
    });

    it('handles database errors', async () => {
      const repo = SummaryRepositoryInPowersync(db);

      // Close the database to trigger an error
      await db.close();

      let result: AsyncResult<unknown> | undefined;
      const unsubscribe = repo.watch((data) => {
        result = data;
      }, settings);

      await waitFor(() => {
        expect(result).toBeDefined();
      });

      expect(result).toBeFailureWithErrors(['The database connection is not open']);

      unsubscribe();
    });
  });
});
