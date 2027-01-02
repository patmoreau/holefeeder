import { Money } from '@holefeeder/shared/core';
import { aCategoryAmounts } from '../__tests__/category-amounts-for-test';
import { CategoryBudget } from './category-budget';

describe('CategoryBudget', () => {
  const budgetOf = (spent: number, { budget = 250, upcoming = 0, elapsedShare = 0.5 } = {}) =>
    CategoryBudget.of(
      aCategoryAmounts({ budgetAmount: Money.valid(budget), spentAmount: Money.valid(spent) }),
      Money.valid(upcoming),
      elapsedShare
    );

  describe('status', () => {
    it.each([
      ['nothing spent', 0, 'onTrack'],
      ['one cent below 80%', 199.99, 'onTrack'],
      ['exactly 80%', 200, 'watch'],
      ['one cent below the budget', 249.99, 'watch'],
      ['exactly the budget', 250, 'used'],
      ['one cent over the budget', 250.01, 'over'],
    ])('for %s', (_, spent, status) => {
      expect(budgetOf(spent).status).toBe(status);
    });

    it('is on track above 80% when spending is not faster than the period', () => {
      expect(budgetOf(225, { elapsedShare: 0.9 }).status).toBe('onTrack');
    });

    it('needs watching above 80% when spending is faster than the period', () => {
      expect(budgetOf(225, { elapsedShare: 0.89 }).status).toBe('watch');
    });

    it('counts the bills still due', () => {
      expect(budgetOf(140, { upcoming: 80 }).status).toBe('watch');
    });

    it('is fully used when the bills still due reach the budget', () => {
      expect(budgetOf(0, { upcoming: 250 }).status).toBe('used');
    });

    it('is expected to go over when only the bills still due exceed the budget', () => {
      expect(budgetOf(190, { upcoming: 80 }).status).toBe('overExpected');
      expect(budgetOf(250, { upcoming: 0.01 }).status).toBe('overExpected');
    });

    it('is over when the spending alone exceeds the budget', () => {
      expect(budgetOf(260, { upcoming: 80 }).status).toBe('over');
    });
  });

  describe('amounts', () => {
    it('leaves what neither spending nor bills use', () => {
      expect(budgetOf(140.1, { upcoming: 80.2 })).toMatchObject({ usedAmount: 220.3, remainingAmount: 29.7, excessAmount: 0 });
    });

    it('measures the excess with the bills still due', () => {
      expect(budgetOf(260, { upcoming: 80 })).toMatchObject({ usedAmount: 340, remainingAmount: 0, excessAmount: 90 });
    });

    it.each([
      [0, 0],
      [199.99, 79],
      [249.99, 99],
      [250, 100],
      [250.01, 101],
      [350, 140],
    ])('shows %s of 250 as %s%%', (spent, percentage) => {
      expect(budgetOf(spent).usedPercentage).toBe(percentage);
    });
  });

  describe('needing attention', () => {
    it('keeps the categories to watch, fully used and over budget, most used first', () => {
      const over = budgetOf(300);
      const expected = budgetOf(200, { upcoming: 80 });
      const used = budgetOf(250);
      const watch = budgetOf(225);

      expect(CategoryBudget.needingAttention([budgetOf(10), watch, used, expected, over])).toEqual([over, expected, used, watch]);
    });

    it('keeps only the most used ones up to a limit', () => {
      const budgets = [210, 260, 230, 300].map((spent) => budgetOf(spent));

      expect(CategoryBudget.needingAttention(budgets, 3).map((budget) => budget.spentAmount)).toEqual([300, 260, 230]);
    });

    it('is empty when every budget is on track', () => {
      expect(CategoryBudget.needingAttention([budgetOf(0), budgetOf(199)], 3)).toEqual([]);
    });
  });
});
