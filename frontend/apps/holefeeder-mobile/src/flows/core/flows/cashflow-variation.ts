import { CategoryType, DateIntervalType, DateOnly, Id, Money, Result, Variation } from '@holefeeder/shared/core';
import { TagList } from '@/flows/core/flows/tag-list';

export type CashflowVariation = {
  id: Id;
  accountId: Id;
  categoryId: Id;
  lastPaidDate?: DateOnly;
  lastCashflowDate?: DateOnly;
  amount: Money;
  description: string;
  effectiveDate: DateOnly;
  frequency: number;
  intervalType: DateIntervalType;
  categoryType: CategoryType;
  categoryName: string;
  categoryColor: string;
  tags: TagList;
};

export const CashflowVariationErrors = {
  neverPaid: 'cashflow-never-paid',
};

const valid = (value: Record<string, unknown>): CashflowVariation => ({
  id: Id.valid(value.id),
  accountId: Id.valid(value.accountId),
  categoryId: Id.valid(value.categoryId),
  lastPaidDate: value.lastPaidDate ? DateOnly.valid(value.lastPaidDate) : undefined,
  lastCashflowDate: value.lastCashflowDate ? DateOnly.valid(value.lastCashflowDate) : undefined,
  amount: Money.valid(value.amount),
  description: value.description as string,
  effectiveDate: DateOnly.valid(value.effectiveDate),
  frequency: value.frequency as number,
  intervalType: DateIntervalType.valid(value.intervalType),
  categoryType: CategoryType.valid(value.categoryType),
  categoryName: value.categoryName as string,
  categoryColor: value.categoryColor as string,
  tags: TagList.valid(value.tags),
});

const forVariations = (cashflow: CashflowVariation) => {
  const lastPaidDate = (): Result<DateOnly | undefined> => {
    if (!cashflow.lastPaidDate) return Result.failure([CashflowVariationErrors.neverPaid]);
    return Result.success(cashflow.lastPaidDate);
  };

  const lastCashflowDate = (): Result<DateOnly | undefined> => {
    if (!cashflow.lastCashflowDate) return Result.failure([CashflowVariationErrors.neverPaid]);
    return Result.success(cashflow.lastCashflowDate);
  };

  const isNotPaid = (nextDate: DateOnly): boolean => {
    // If never paid, then any date >= effectiveDate is unpaid
    if (!cashflow || !cashflow.lastPaidDate || !cashflow.lastCashflowDate) {
      return nextDate >= cashflow.effectiveDate;
    }

    return nextDate > cashflow.lastPaidDate && nextDate > cashflow.lastCashflowDate;
  };

  const getUpcomingDates = (toDate: DateOnly): DateOnly[] => {
    const dates = DateIntervalType.datesInRange(
      cashflow.effectiveDate,
      cashflow.effectiveDate,
      toDate,
      cashflow.frequency,
      cashflow.intervalType
    );
    return dates.filter((futureDate) => isNotPaid(futureDate));
  };

  const calculateUpcomingVariation = (toDate: DateOnly): Variation => {
    const upcomingDates = getUpcomingDates(toDate);

    return Variation.multiply(
      Variation.multiply(Variation.valid(cashflow.amount), CategoryType.multiplier[cashflow.categoryType]),
      upcomingDates.length
    );
  };

  return {
    lastPaidDate: lastPaidDate,
    lastCashflowDate: lastCashflowDate,
    isNotPaid: isNotPaid,
    getUpcomingDates: getUpcomingDates,
    calculateUpcomingVariation: calculateUpcomingVariation,
  };
};

export const CashflowVariation = {
  valid: valid,
  forVariation: forVariations,
};
