import { LocalFormatter, Money } from '@holefeeder/shared/core';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { CategoryBudget } from '@/category-budgets/core/category-budget';
import { BudgetBarView } from '@/category-budgets/presentation/BudgetBarView';
import { BudgetStatusText } from '@/category-budgets/presentation/BudgetStatusText';
import { BudgetLabel } from '@/category-budgets/presentation/core/budget-label';
import { tk } from '@/i18n/translations';
import { AppColumn } from '@/shared/presentation/components/native/AppColumn';
import { AppModifiers } from '@/shared/presentation/components/native/AppModifiers';
import { AppRow } from '@/shared/presentation/components/native/AppRow';
import { AppSpacer } from '@/shared/presentation/components/native/AppSpacer';
import { AppText } from '@/shared/presentation/components/native/AppText';
import { useLocaleFormatter } from '@/shared/presentation/core/use-local-formatter';

const oneLine = [AppModifiers.singleLine, AppModifiers.shrinkToFit(0.6)];

type BudgetToWatchCardProps = { budget: CategoryBudget };

export const BudgetToWatchCard = ({ budget }: BudgetToWatchCardProps) => {
  const { t } = useTranslation();
  const { currentLocale, currencyCode } = useLocaleFormatter();

  const currency = (amount: Money) => LocalFormatter.currency(amount, currentLocale, currencyCode);

  return (
    <AppColumn
      testID="dashboard-budget-to-watch"
      alignment="start"
      spacing={6}
      onPress={() => router.push('/(app)/insights/spending')}
      modifiers={[AppModifiers.fillWidth, AppModifiers.readAsOne, AppModifiers.readAsButton]}
    >
      <AppRow spacing={8} alignment="center">
        <AppText variant="defaultSemiBold" modifiers={oneLine}>
          {budget.categoryName}
        </AppText>
        <AppSpacer flexible />
        <BudgetStatusText label={BudgetLabel.of(budget)} variant="defaultSemiBold" />
      </AppRow>
      <BudgetBarView budget={budget} />
      <AppRow spacing={8} alignment="center">
        <AppText variant="footnote" modifiers={oneLine}>
          {t(tk.categoryBudgets.amountOfBudget, { used: currency(budget.usedAmount), budget: currency(budget.budgetAmount) })}
        </AppText>
        <AppSpacer flexible />
        <AppText variant="footnote">{LocalFormatter.percent(budget.usedPercentage, currentLocale)}</AppText>
      </AppRow>
      {Money.toCents(budget.upcomingAmount) > 0 && (
        <AppText variant="footnote">{t(tk.categoryBudgets.upcoming, { amount: currency(budget.upcomingAmount) })}</AppText>
      )}
    </AppColumn>
  );
};
