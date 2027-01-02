import { LocalFormatter, Money } from '@holefeeder/shared/core';
import { useTranslation } from 'react-i18next';
import { CategoryBudget } from '@/category-budgets/core/category-budget';
import { BudgetBarView } from '@/category-budgets/presentation/BudgetBarView';
import { BudgetStatusText } from '@/category-budgets/presentation/BudgetStatusText';
import { BudgetLabel } from '@/category-budgets/presentation/core/budget-label';
import { tk } from '@/i18n/translations';
import { AppColumn } from '@/shared/presentation/components/native/AppColumn';
import { AppIcon } from '@/shared/presentation/components/native/AppIcon';
import { AppListItem } from '@/shared/presentation/components/native/AppListItem';
import { AppModifiers } from '@/shared/presentation/components/native/AppModifiers';
import { AppRow } from '@/shared/presentation/components/native/AppRow';
import { AppSpacer } from '@/shared/presentation/components/native/AppSpacer';
import { AppText } from '@/shared/presentation/components/native/AppText';
import { AppIconMap } from '@/shared/presentation/core/app-icon-map';
import { useLocaleFormatter } from '@/shared/presentation/core/use-local-formatter';
import { CategorySpending } from '@/statistics/core/category-spending';

const oneLine = [AppModifiers.singleLine, AppModifiers.shrinkToFit(0.6)];

type CategorySpendingCardProps = {
  item: CategorySpending;
  budget?: CategoryBudget;
};

export const CategorySpendingCard = ({ item, budget }: CategorySpendingCardProps) => {
  const { t } = useTranslation();
  const { currentLocale, currencyCode } = useLocaleFormatter();

  const currency = (amount: Money) => LocalFormatter.currency(amount, currentLocale, currencyCode);
  const average = Money.toCents(item.avgAmount) > 0 && (
    <AppText variant="footnote">{t(tk.insights.categoryBreakdown.avgPerPeriod, { amount: currency(item.avgAmount) })}</AppText>
  );

  if (!budget) {
    return (
      <AppListItem>
        <AppListItem.Leading>
          <AppIcon name={AppIconMap.category.ios} size={20} color={item.color} />
        </AppListItem.Leading>
        <AppText variant="defaultSemiBold">{item.categoryName}</AppText>
        <AppListItem.Trailing>
          <AppColumn alignment="end">
            <AppText variant="defaultSemiBold">{currency(item.spentAmount)}</AppText>
            {average}
          </AppColumn>
        </AppListItem.Trailing>
      </AppListItem>
    );
  }

  return (
    <AppColumn alignment="start" spacing={6} modifiers={[AppModifiers.fillWidth]}>
      <AppRow spacing={8} alignment="center">
        <AppIcon name={AppIconMap.category.ios} size={20} color={item.color} />
        <AppText variant="defaultSemiBold" modifiers={oneLine}>
          {item.categoryName}
        </AppText>
        <AppSpacer flexible />
        <AppText variant="defaultSemiBold" modifiers={oneLine}>
          {t(tk.categoryBudgets.amountOfBudget, { used: currency(budget.usedAmount), budget: currency(budget.budgetAmount) })}
        </AppText>
      </AppRow>
      <BudgetBarView budget={budget} />
      <AppRow spacing={8} alignment="center">
        <BudgetStatusText label={BudgetLabel.of(budget)} />
        <AppSpacer flexible />
        <AppText variant="footnote">{LocalFormatter.percent(budget.usedPercentage, currentLocale)}</AppText>
      </AppRow>
      {Money.toCents(budget.upcomingAmount) > 0 && (
        <AppText variant="footnote">{t(tk.categoryBudgets.upcoming, { amount: currency(budget.upcomingAmount) })}</AppText>
      )}
      {average}
    </AppColumn>
  );
};
