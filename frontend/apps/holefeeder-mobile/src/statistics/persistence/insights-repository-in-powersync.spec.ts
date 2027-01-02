import { type AsyncResult, DateIntervalTypes, DateOnly, Money, withDate } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { waitFor } from '@testing-library/react-native';
import { startOfMonth } from 'date-fns';
import { aCategory, CategoryForTest } from '@/flows/core/categories/__tests__/category-for-test';
import { aTransaction } from '@/flows/core/flows/__tests__/transaction-for-test';
import { TagList } from '@/flows/core/flows/tag-list';
import { System } from '@/shared/core/system';
import { DatabaseForTest, setupDatabaseForTest } from '@/shared/persistence/__tests__/database-for-test';
import { InsightsRepository } from '@/statistics/core/insights-repository';
import { CategoryDayTotal } from '../core/category-day-total';
import { CategoryIncome } from '../core/category-income';
import { CategorySpending } from '../core/category-spending';
import { CategoryTagSpending } from '../core/category-tag-spending';
import { TagIncome } from '../core/tag-income';
import { TagSpending } from '../core/tag-spending';
import { InsightsRepositoryInPowersync } from './insights-repository-in-powersync';

describe('InsightsRepositoryInPowersync', () => {
  const month1 = withDate(startOfMonth(new Date(2026, 0, 1))).toDateOnly();
  const month2 = withDate(startOfMonth(new Date(2026, 1, 1))).toDateOnly();
  const month3 = withDate(startOfMonth(new Date(2026, 2, 1))).toDateOnly();
  const month4 = withDate(startOfMonth(new Date(2026, 3, 1))).toDateOnly();
  const month5 = withDate(startOfMonth(new Date(2026, 4, 1))).toDateOnly();
  const periodStart = withDate(new Date(2026, 4, 1)).toDateOnly();
  const effectiveDate = withDate(periodStart).addDays(5).toDateOnly();
  const settings = aSettings({
    effectiveDate: month1,
    intervalType: DateIntervalTypes.monthly,
    frequency: 1,
  });
  let db: DatabaseForTest;
  let repo: InsightsRepository;
  let foodCategory: CategoryForTest;
  let homeCategory: CategoryForTest;
  // let rareCategory: CategoryForTest;

  beforeEach(async () => {
    db = await setupDatabaseForTest();
    repo = InsightsRepositoryInPowersync(db);

    foodCategory = await aCategory({ name: 'Food', type: 'expense', color: '#ff0000', budgetAmount: Money.valid(500) }).store(db);
    homeCategory = await aCategory({ name: 'Home', type: 'expense', color: '#00ff00' }).store(db);

    await aTransaction({
      categoryId: foodCategory.id,
      amount: Money.valid(100),
      date: withDate(month1).addDays(1).toDateOnly(),
      tags: TagList.valid(['groceries', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: foodCategory.id,
      amount: Money.valid(101),
      date: withDate(month1).addDays(11).toDateOnly(),
      tags: TagList.valid(['restaurant', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: foodCategory.id,
      amount: Money.valid(102),
      date: withDate(month2).addDays(2).toDateOnly(),
      tags: TagList.valid(['groceries', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: foodCategory.id,
      amount: Money.valid(103),
      date: withDate(month2).addDays(12).toDateOnly(),
      tags: TagList.valid(['restaurant', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: foodCategory.id,
      amount: Money.valid(104),
      date: withDate(month3).addDays(3).toDateOnly(),
      tags: TagList.valid(['groceries', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: foodCategory.id,
      amount: Money.valid(105),
      date: withDate(month3).addDays(13).toDateOnly(),
      tags: TagList.valid(['restaurant', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: foodCategory.id,
      amount: Money.valid(106),
      date: withDate(month4).addDays(4).toDateOnly(),
      tags: TagList.valid(['groceries', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: foodCategory.id,
      amount: Money.valid(107),
      date: withDate(month4).addDays(14).toDateOnly(),
      tags: TagList.valid(['restaurant', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: foodCategory.id,
      amount: Money.valid(108),
      date: withDate(month5).addDays(5).toDateOnly(),
      tags: TagList.valid(['groceries', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: foodCategory.id,
      amount: Money.valid(109),
      date: withDate(month5).addDays(15).toDateOnly(),
      tags: TagList.valid(['restaurant', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: homeCategory.id,
      amount: Money.valid(500),
      date: withDate(month1).addDays(1).toDateOnly(),
      tags: TagList.valid(['utilities', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: homeCategory.id,
      amount: Money.valid(501),
      date: withDate(month2).addDays(1).toDateOnly(),
      tags: TagList.valid(['utilities', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: homeCategory.id,
      amount: Money.valid(502),
      date: withDate(month3).addDays(10).toDateOnly(),
      tags: TagList.valid(['utilities', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: homeCategory.id,
      amount: Money.valid(503),
      date: withDate(month4).addDays(18).toDateOnly(),
      tags: TagList.valid(['utilities', 'travel']),
    }).store(db);
    await aTransaction({
      categoryId: homeCategory.id,
      amount: Money.valid(504),
      date: withDate(month5).addDays(25).toDateOnly(),
      tags: TagList.valid(['utilities', 'travel']),
    }).store(db);
  });

  afterEach(async () => {
    await db.cleanupTestDb();
  });

  describe('watch category spending', () => {
    let result: AsyncResult<CategorySpending[]> | undefined;

    const watchCategorySpending = (effectiveDate: DateOnly) => {
      return repo.watchCategorySpending(
        (data) => {
          result = data;
        },
        effectiveDate,
        settings
      );
    };

    it('returns category spending when there is no previous period', async () => {
      const unsubscribe = watchCategorySpending(settings.effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ categoryName: 'Home', spentAmount: Money.valid(500), avgAmount: Money.ZERO }),
        expect.objectContaining({ categoryName: 'Food', spentAmount: Money.valid(201), avgAmount: Money.ZERO }),
      ]);

      unsubscribe();
    });

    it('returns category spending with average of previous periods', async () => {
      const unsubscribe = watchCategorySpending(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ categoryName: 'Home', spentAmount: Money.valid(504), avgAmount: Money.valid(501.5) }),
        expect.objectContaining({ categoryName: 'Food', spentAmount: Money.valid(217), avgAmount: Money.valid(207) }),
      ]);

      unsubscribe();
    });

    it('includes ZERO spent amount', async () => {
      const rareCategory = await aCategory({ name: 'Rare', type: 'expense' }).store(db);

      await aTransaction({
        categoryId: rareCategory.id,
        amount: Money.valid(1000),
        date: month3,
        tags: TagList.valid(['taxes']),
      }).store(db);

      const unsubscribe = watchCategorySpending(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ categoryName: 'Home' }),
        expect.objectContaining({ categoryName: 'Rare', spentAmount: Money.ZERO, avgAmount: Money.valid(500) }),
        expect.objectContaining({ categoryName: 'Food' }),
      ]);

      unsubscribe();
    });

    it('excludes gain categories', async () => {
      const gainCategory = await aCategory({ name: 'Salary', type: 'gain' }).store(db);

      await aTransaction({ categoryId: gainCategory.id, amount: Money.valid(200), date: periodStart }).store(db);

      const unsubscribe = watchCategorySpending(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ categoryName: 'Home' }),
        expect.objectContaining({ categoryName: 'Food' }),
      ]);

      unsubscribe();
    });

    it('excludes system categories', async () => {
      const systemCategory = await aCategory({ name: 'Transfer', type: 'expense', system: System.valid(true) }).store(db);

      await aTransaction({ categoryId: systemCategory.id, amount: Money.valid(300), date: periodStart }).store(db);

      const unsubscribe = watchCategorySpending(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ categoryName: 'Home' }),
        expect.objectContaining({ categoryName: 'Food' }),
      ]);

      unsubscribe();
    });

    it('handles database errors', async () => {
      await db.close();

      const unsubscribe = watchCategorySpending(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeFailureWithErrors(['The database connection is not open']);

      unsubscribe();
    });
  });

  describe('watch category income', () => {
    let result: AsyncResult<CategoryIncome[]> | undefined;

    beforeEach(async () => {
      const payCheck = await aCategory({ name: 'Pay check', type: 'gain' }).store(db);
      const freelance = await aCategory({ name: 'Freelance', type: 'gain' }).store(db);

      for (const [month, amount] of [
        [month1, 4000],
        [month2, 4100],
        [month3, 4200],
        [month4, 4300],
        [month5, 4400],
      ] as const) {
        await aTransaction({ categoryId: payCheck.id, amount: Money.valid(amount), date: withDate(month).addDays(1).toDateOnly() }).store(db);
      }
      await aTransaction({ categoryId: freelance.id, amount: Money.valid(200), date: withDate(month5).addDays(3).toDateOnly() }).store(db);
    });

    const watchCategoryIncome = (effectiveDate: DateOnly) => {
      return repo.watchCategoryIncome(
        (data) => {
          result = data;
        },
        effectiveDate,
        settings
      );
    };

    it('returns category income when there is no previous period', async () => {
      const unsubscribe = watchCategoryIncome(settings.effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ categoryName: 'Pay check', receivedAmount: Money.valid(4000), avgAmount: Money.ZERO }),
      ]);

      unsubscribe();
    });

    it('returns category income with average of previous periods', async () => {
      const unsubscribe = watchCategoryIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ categoryName: 'Pay check', receivedAmount: Money.valid(4400), avgAmount: Money.valid(4150) }),
        expect.objectContaining({ categoryName: 'Freelance', receivedAmount: Money.valid(200), avgAmount: Money.ZERO }),
      ]);

      unsubscribe();
    });

    it('includes ZERO received amount', async () => {
      const gift = await aCategory({ name: 'Gift', type: 'gain' }).store(db);

      await aTransaction({ categoryId: gift.id, amount: Money.valid(600), date: month3 }).store(db);

      const unsubscribe = watchCategoryIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ categoryName: 'Pay check' }),
        expect.objectContaining({ categoryName: 'Gift', receivedAmount: Money.ZERO, avgAmount: Money.valid(300) }),
        expect.objectContaining({ categoryName: 'Freelance' }),
      ]);

      unsubscribe();
    });

    it('excludes expense categories', async () => {
      const unsubscribe = watchCategoryIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ categoryName: 'Pay check' }),
        expect.objectContaining({ categoryName: 'Freelance' }),
      ]);

      unsubscribe();
    });

    it('excludes system categories', async () => {
      const transferIn = await aCategory({ name: 'Transfer In', type: 'gain', system: System.valid(true) }).store(db);

      await aTransaction({ categoryId: transferIn.id, amount: Money.valid(900), date: periodStart }).store(db);

      const unsubscribe = watchCategoryIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ categoryName: 'Pay check' }),
        expect.objectContaining({ categoryName: 'Freelance' }),
      ]);

      unsubscribe();
    });

    it('handles database errors', async () => {
      await db.close();

      const unsubscribe = watchCategoryIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeFailureWithErrors(['The database connection is not open']);

      unsubscribe();
    });
  });

  describe('watch tag spending', () => {
    let result: AsyncResult<TagSpending[]> | undefined;

    const watchTagSpending = (effectiveDate: DateOnly) => {
      return repo.watchTagSpending(
        (data) => {
          result = data;
        },
        effectiveDate,
        settings
      );
    };

    it('returns tag spending summed across all categories when there is no previous periods', async () => {
      const unsubscribe = watchTagSpending(settings.effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ tag: 'travel', spentAmount: Money.valid(701), avgAmount: Money.ZERO }),
        expect.objectContaining({ tag: 'utilities', spentAmount: Money.valid(500), avgAmount: Money.ZERO }),
        expect.objectContaining({ tag: 'restaurant', spentAmount: Money.valid(101), avgAmount: Money.ZERO }),
        expect.objectContaining({ tag: 'groceries', spentAmount: Money.valid(100), avgAmount: Money.ZERO }),
      ]);

      unsubscribe();
    });

    it('returns tag spending summed across all categories with average of the previous period', async () => {
      const unsubscribe = watchTagSpending(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ tag: 'travel', spentAmount: Money.valid(721), avgAmount: Money.valid(708.5) }),
        expect.objectContaining({ tag: 'utilities', spentAmount: Money.valid(504), avgAmount: Money.valid(501.5) }),
        expect.objectContaining({ tag: 'restaurant', spentAmount: Money.valid(109), avgAmount: Money.valid(104) }),
        expect.objectContaining({ tag: 'groceries', spentAmount: Money.valid(108), avgAmount: Money.valid(103) }),
      ]);

      unsubscribe();
    });

    it('includes ZERO spent amount', async () => {
      const rareCategory = await aCategory({ name: 'Rare', type: 'expense' }).store(db);

      await aTransaction({
        categoryId: rareCategory.id,
        amount: Money.valid(1000),
        date: month3,
        tags: TagList.valid(['taxes']),
      }).store(db);

      const unsubscribe = watchTagSpending(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ tag: 'travel' }),
        expect.objectContaining({ tag: 'utilities' }),
        expect.objectContaining({ tag: 'taxes', spentAmount: Money.ZERO, avgAmount: Money.valid(500) }),
        expect.objectContaining({ tag: 'restaurant' }),
        expect.objectContaining({ tag: 'groceries' }),
      ]);

      unsubscribe();
    });

    it('excludes transactions from gain categories', async () => {
      const gainCategory = await aCategory({ name: 'Salary', type: 'gain' }).store(db);

      await aTransaction({
        categoryId: gainCategory.id,
        amount: Money.valid(1),
        date: periodStart,
        tags: TagList.valid(['other']),
      }).store(db);

      const unsubscribe = watchTagSpending(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ tag: 'travel' }),
        expect.objectContaining({ tag: 'utilities' }),
        expect.objectContaining({ tag: 'restaurant' }),
        expect.objectContaining({ tag: 'groceries' }),
      ]);

      unsubscribe();
    });

    it('excludes transactions from system categories', async () => {
      const systemCategory = await aCategory({ name: 'Transfer', type: 'expense', system: true as System }).store(db);

      await aTransaction({
        categoryId: systemCategory.id,
        amount: Money.valid(300),
        date: periodStart,
        tags: TagList.valid(['food']),
      }).store(db);

      const unsubscribe = watchTagSpending(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ tag: 'travel' }),
        expect.objectContaining({ tag: 'utilities' }),
        expect.objectContaining({ tag: 'restaurant' }),
        expect.objectContaining({ tag: 'groceries' }),
      ]);

      unsubscribe();
    });

    it('handles database errors', async () => {
      await db.close();

      const unsubscribe = watchTagSpending(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeFailureWithErrors(['The database connection is not open']);

      unsubscribe();
    });
  });

  describe('watch tag income', () => {
    let result: AsyncResult<TagIncome[]> | undefined;
    let payCheckId: CategoryForTest['id'];

    beforeEach(async () => {
      const payCheck = await aCategory({ name: 'Pay check', type: 'gain' }).store(db);
      const freelance = await aCategory({ name: 'Freelance', type: 'gain' }).store(db);
      payCheckId = payCheck.id;

      for (const [month, amount] of [
        [month1, 4000],
        [month2, 4100],
        [month3, 4200],
        [month4, 4300],
        [month5, 4400],
      ] as const) {
        await aTransaction({
          categoryId: payCheck.id,
          amount: Money.valid(amount),
          date: withDate(month).addDays(1).toDateOnly(),
          tags: TagList.valid(['salary']),
        }).store(db);
      }
      await aTransaction({
        categoryId: freelance.id,
        amount: Money.valid(200),
        date: withDate(month5).addDays(3).toDateOnly(),
        tags: TagList.valid(['side', 'client-a']),
      }).store(db);
    });

    const watchTagIncome = (effectiveDate: DateOnly) => {
      return repo.watchTagIncome(
        (data) => {
          result = data;
        },
        effectiveDate,
        settings
      );
    };

    it('returns tag income when there is no previous period', async () => {
      const unsubscribe = watchTagIncome(settings.effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([{ tag: 'salary', receivedAmount: Money.valid(4000), avgAmount: Money.ZERO }]);

      unsubscribe();
    });

    it('returns tag income with average of previous periods, counting each tag of a transaction', async () => {
      const unsubscribe = watchTagIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        { tag: 'salary', receivedAmount: Money.valid(4400), avgAmount: Money.valid(4150) },
        { tag: 'client-a', receivedAmount: Money.valid(200), avgAmount: Money.ZERO },
        { tag: 'side', receivedAmount: Money.valid(200), avgAmount: Money.ZERO },
      ]);

      unsubscribe();
    });

    it('includes ZERO received amount for a tag seen only in previous periods', async () => {
      await aTransaction({ categoryId: payCheckId, amount: Money.valid(600), date: month3, tags: TagList.valid(['gift']) }).store(db);

      const unsubscribe = watchTagIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        expect.objectContaining({ tag: 'salary' }),
        { tag: 'gift', receivedAmount: Money.ZERO, avgAmount: Money.valid(300) },
        expect.objectContaining({ tag: 'client-a' }),
        expect.objectContaining({ tag: 'side' }),
      ]);

      unsubscribe();
    });

    it('excludes transactions from expense categories', async () => {
      await aTransaction({ categoryId: foodCategory.id, amount: Money.valid(50), date: periodStart, tags: TagList.valid(['salary']) }).store(
        db
      );

      const unsubscribe = watchTagIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        { tag: 'salary', receivedAmount: Money.valid(4400), avgAmount: Money.valid(4150) },
        { tag: 'client-a', receivedAmount: Money.valid(200), avgAmount: Money.ZERO },
        { tag: 'side', receivedAmount: Money.valid(200), avgAmount: Money.ZERO },
      ]);

      unsubscribe();
    });

    it('excludes transactions from system categories', async () => {
      const transferIn = await aCategory({ name: 'Transfer In', type: 'gain', system: System.valid(true) }).store(db);

      await aTransaction({ categoryId: transferIn.id, amount: Money.valid(900), date: periodStart, tags: TagList.valid(['salary']) }).store(db);

      const unsubscribe = watchTagIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        { tag: 'salary', receivedAmount: Money.valid(4400), avgAmount: Money.valid(4150) },
        { tag: 'client-a', receivedAmount: Money.valid(200), avgAmount: Money.ZERO },
        { tag: 'side', receivedAmount: Money.valid(200), avgAmount: Money.ZERO },
      ]);

      unsubscribe();
    });

    it('ignores untagged income and blank tags', async () => {
      await aTransaction({ categoryId: payCheckId, amount: Money.valid(100), date: periodStart, tags: TagList.valid([]) }).store(db);
      await aTransaction({ categoryId: payCheckId, amount: Money.valid(70), date: periodStart, tags: TagList.valid(['', ' ']) }).store(db);

      const unsubscribe = watchTagIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        { tag: 'salary', receivedAmount: Money.valid(4400), avgAmount: Money.valid(4150) },
        { tag: 'client-a', receivedAmount: Money.valid(200), avgAmount: Money.ZERO },
        { tag: 'side', receivedAmount: Money.valid(200), avgAmount: Money.ZERO },
      ]);

      unsubscribe();
    });

    it('handles database errors', async () => {
      await db.close();

      const unsubscribe = watchTagIncome(effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeFailureWithErrors(['The database connection is not open']);

      unsubscribe();
    });
  });

  describe('watch category tag spending', () => {
    let result: AsyncResult<CategoryTagSpending[]> | undefined;

    const watchCategoryTagSpending = (effectiveDate: DateOnly) => {
      return repo.watchCategoryTagSpending(
        (data) => {
          result = data;
        },
        effectiveDate,
        settings
      );
    };

    it('returns tag spending broken down per category for the current period', async () => {
      const unsubscribe = watchCategoryTagSpending(settings.effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        { categoryId: foodCategory.id, tag: 'travel', spentAmount: Money.valid(201) },
        { categoryId: foodCategory.id, tag: 'restaurant', spentAmount: Money.valid(101) },
        { categoryId: foodCategory.id, tag: 'groceries', spentAmount: Money.valid(100) },
        { categoryId: homeCategory.id, tag: 'travel', spentAmount: Money.valid(500) },
        { categoryId: homeCategory.id, tag: 'utilities', spentAmount: Money.valid(500) },
      ]);

      unsubscribe();
    });

    it('ignores transactions without tags', async () => {
      await aTransaction({
        categoryId: foodCategory.id,
        amount: Money.valid(999),
        date: withDate(month1).addDays(2).toDateOnly(),
        tags: TagList.valid([]),
      }).store(db);

      const unsubscribe = watchCategoryTagSpending(settings.effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue([
        { categoryId: foodCategory.id, tag: 'travel', spentAmount: Money.valid(201) },
        { categoryId: foodCategory.id, tag: 'restaurant', spentAmount: Money.valid(101) },
        { categoryId: foodCategory.id, tag: 'groceries', spentAmount: Money.valid(100) },
        { categoryId: homeCategory.id, tag: 'travel', spentAmount: Money.valid(500) },
        { categoryId: homeCategory.id, tag: 'utilities', spentAmount: Money.valid(500) },
      ]);

      unsubscribe();
    });

    it('excludes transactions from gain categories', async () => {
      const gainCategory = await aCategory({ name: 'Salary', type: 'gain' }).store(db);

      await aTransaction({
        categoryId: gainCategory.id,
        amount: Money.valid(1),
        date: settings.effectiveDate,
        tags: TagList.valid(['other']),
      }).store(db);

      const unsubscribe = watchCategoryTagSpending(settings.effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue(expect.not.arrayContaining([expect.objectContaining({ tag: 'other' })]));

      unsubscribe();
    });

    it('excludes transactions from system categories', async () => {
      const systemCategory = await aCategory({ name: 'Transfer', type: 'expense', system: true as System }).store(db);

      await aTransaction({
        categoryId: systemCategory.id,
        amount: Money.valid(300),
        date: settings.effectiveDate,
        tags: TagList.valid(['hidden']),
      }).store(db);

      const unsubscribe = watchCategoryTagSpending(settings.effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeSuccessWithValue(expect.not.arrayContaining([expect.objectContaining({ tag: 'hidden' })]));

      unsubscribe();
    });

    it('handles database errors', async () => {
      await db.close();

      const unsubscribe = watchCategoryTagSpending(settings.effectiveDate);

      await waitFor(() => expect(result).toBeDefined());

      expect(result).toBeFailureWithErrors(['The database connection is not open']);

      unsubscribe();
    });
  });

  describe('watchCategoryDayTotals', () => {
    it('totals each day of every category, with its budget, leaving transfers out', async () => {
      const emptyDb = await setupDatabaseForTest();
      const date = DateOnly.valid('2026-05-02');
      const food = await aCategory({ type: 'expense', budgetAmount: Money.valid(450.5) }).store(emptyDb);
      const unused = await aCategory({ type: 'expense', budgetAmount: Money.valid(75) }).store(emptyDb);
      const salary = await aCategory({ type: 'gain', budgetAmount: Money.ZERO }).store(emptyDb);
      const transfer = await aCategory({ type: 'expense', system: System.valid(true) }).store(emptyDb);
      await aTransaction({ categoryId: food.id, date, amount: Money.valid(10.25) }).store(emptyDb);
      await aTransaction({ categoryId: food.id, date, amount: Money.valid(5) }).store(emptyDb);
      await aTransaction({ categoryId: food.id, date: DateOnly.valid('2026-05-03'), amount: Money.valid(7) }).store(emptyDb);
      await aTransaction({ categoryId: salary.id, date, amount: Money.valid(3000) }).store(emptyDb);
      await aTransaction({ categoryId: transfer.id, date, amount: Money.valid(800) }).store(emptyDb);
      let result: AsyncResult<CategoryDayTotal[]> | undefined;

      const unsubscribe = InsightsRepositoryInPowersync(emptyDb).watchCategoryDayTotals((data) => (result = data));

      await waitFor(() => expect(result?.isSuccess).toBe(true));
      unsubscribe();
      const totals = result?.isSuccess ? result.value : [];
      expect(totals).toHaveLength(4);
      expect(totals).toEqual(
        expect.arrayContaining([
          { categoryId: food.id, categoryType: 'expense', budgetAmount: 450.5, date: '2026-05-02', total: 15.25 },
          { categoryId: food.id, categoryType: 'expense', budgetAmount: 450.5, date: '2026-05-03', total: 7 },
          { categoryId: unused.id, categoryType: 'expense', budgetAmount: 75, date: undefined, total: 0 },
          { categoryId: salary.id, categoryType: 'gain', budgetAmount: 0, date: '2026-05-02', total: 3000 },
        ])
      );
    });
  });
});
