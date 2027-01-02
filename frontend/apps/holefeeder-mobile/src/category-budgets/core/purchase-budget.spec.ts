import { DateOnly, Id, Money } from '@holefeeder/shared/core';
import { aCategoryAmounts } from '../__tests__/category-amounts-for-test';
import { BudgetPeriod } from './budget-period';
import { CategoryBudget } from './category-budget';
import { PurchaseBudget } from './purchase-budget';

describe('PurchaseBudget', () => {
  const period = BudgetPeriod.of({ start: DateOnly.valid('2027-01-01'), end: DateOnly.valid('2027-01-31') }, DateOnly.valid('2027-01-18'));
  const restaurants = aCategoryAmounts({ budgetAmount: Money.valid(250), spentAmount: Money.valid(148) });
  const before = CategoryBudget.of(restaurants, Money.valid(80), period.elapsedShare);
  const budgets = { period, budgets: [CategoryBudget.of(aCategoryAmounts(), Money.ZERO, period.elapsedShare), before] };

  const preview = (amount: number, date = '2027-01-18', categoryId: Id = restaurants.categoryId) =>
    PurchaseBudget.preview(budgets, { categoryId, date: DateOnly.valid(date), amount });

  it('adds the purchase to what the category has used', () => {
    expect(preview(10.5)).toEqual({ before, after: expect.objectContaining({ usedAmount: 238.5, remainingAmount: 11.5, status: 'watch' }) });
  });

  it('shows by how much the purchase exceeds the budget', () => {
    expect(preview(35)?.after).toMatchObject({ excessAmount: 13, upcomingAmount: 80 });
  });

  it('changes nothing while the amount is zero or not a number yet', () => {
    expect(preview(0)).toEqual({ before, after: before });
    expect(preview(NaN)).toEqual({ before, after: before });
  });

  it.each(['2027-01-01', '2027-01-31'])('covers a purchase on %s, within the period', (date) => {
    expect(preview(35, date)?.after.excessAmount).toBe(13);
  });

  it.each(['2026-12-31', '2027-02-01'])('says nothing for a purchase on %s, outside the period', (date) => {
    expect(preview(35, date)).toBeUndefined();
  });

  it('says nothing for a category without a budget', () => {
    expect(preview(35, '2027-01-18', aCategoryAmounts().categoryId)).toBeUndefined();
  });
});
