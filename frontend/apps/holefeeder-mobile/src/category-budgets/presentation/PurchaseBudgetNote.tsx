import { LocalFormatter, Money } from '@holefeeder/shared/core';
import { useTranslation } from 'react-i18next';
import { PurchaseBudget, type PurchaseDetails } from '@/category-budgets/core/purchase-budget';
import { tk } from '@/i18n/translations';
import { AppColumn } from '@/shared/presentation/components/native/AppColumn';
import { AppModifiers } from '@/shared/presentation/components/native/AppModifiers';
import { AppText } from '@/shared/presentation/components/native/AppText';
import { useLocaleFormatter } from '@/shared/presentation/core/use-local-formatter';
import { BudgetBarView } from './BudgetBarView';
import { BudgetStatusText } from './BudgetStatusText';
import { PurchaseBudgetLabel } from './core/purchase-budget-label';
import { useCategoryBudgets } from './core/use-category-budgets';

export const PurchaseBudgetNote = (purchase: PurchaseDetails) => {
  const { t } = useTranslation();
  const { currentLocale, currencyCode } = useLocaleFormatter();
  const budgets = useCategoryBudgets();

  const preview = budgets.isSuccess ? PurchaseBudget.preview(budgets.value, purchase) : undefined;
  if (!preview) return null;

  const { before, after } = preview;
  const currency = (amount: Money) => LocalFormatter.currency(amount, currentLocale, currencyCode);

  return (
    <AppColumn testID="purchase-budget-note" alignment="start" spacing={6} modifiers={[AppModifiers.fillWidth, AppModifiers.readAsOne]}>
      <BudgetBarView budget={after} />
      <BudgetStatusText label={PurchaseBudgetLabel.of(preview)} />
      {after !== before && Money.toCents(before.remainingAmount) > 0 && (
        <AppText variant="footnote">
          {t(tk.categoryBudgets.purchase.leftBefore, {
            amount: currency(before.remainingAmount),
            budget: currency(before.budgetAmount),
          })}
        </AppText>
      )}
    </AppColumn>
  );
};
