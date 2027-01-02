import { LocalFormatter, Money } from '@holefeeder/shared/core';
import { type TFunction } from 'i18next';
import { type BudgetStatus } from '@/category-budgets/core/category-budget';
import { BudgetWarning } from '@/category-budgets/core/warn-about-budgets/budget-warning';
import { tk } from '@/i18n/translations';

type Formatting = { t: TFunction; currentLocale: string; currencyCode: string };

const keys = tk.categoryBudgets.warning;

const titleKeyOf = (status: BudgetStatus): string => {
  if (status === 'over') return keys.titleOver;
  return status === 'overExpected' ? keys.titleOverExpected : keys.title;
};

const of = ({ budget, period }: BudgetWarning, { t, currentLocale, currencyCode }: Formatting) => {
  const currency = (amount: Money) => LocalFormatter.currency(amount, currentLocale, currencyCode);

  const body = (): string => {
    if (budget.status === 'over') return t(keys.over, { amount: currency(budget.excessAmount) });
    if (budget.status === 'overExpected') return t(keys.overExpected, { amount: currency(budget.excessAmount) });
    if (budget.status === 'used') return t(keys.used);

    const amount = currency(budget.remainingAmount);
    return period.daysLeft > 0 ? t(keys.left, { amount, count: period.daysLeft }) : t(keys.leftLastDay, { amount });
  };

  return { title: t(titleKeyOf(budget.status), { category: budget.categoryName, percentage: budget.usedPercentage }), body: body() };
};

export const BudgetWarningText = { of: of } as const;
