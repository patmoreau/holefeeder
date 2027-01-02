import { useTranslation } from 'react-i18next';
import { CategoryBudgets } from '@/category-budgets/core/watch-category-budgets/watch-category-budgets-use-case';
import { BudgetPeriodNote } from '@/category-budgets/presentation/BudgetPeriodNote';
import { useCategoryBudgets } from '@/category-budgets/presentation/core/use-category-budgets';
import { tk } from '@/i18n/translations';
import { AppFieldSection } from '@/shared/presentation/components/native/AppFieldSection';
import { AppListForEach } from '@/shared/presentation/components/native/AppListForEach';
import { AppListSectionTitle } from '@/shared/presentation/components/native/AppListSectionTitle';
import { AppText } from '@/shared/presentation/components/native/AppText';
import { CategorySpendingCard } from './CategorySpendingCard';
import { useCategorySpending } from './core/use-category-spending';

export const CategorySpendingList = () => {
  const { t } = useTranslation();
  const result = useCategorySpending();
  const budgets = useCategoryBudgets();

  if (!result.isSuccess || result.value.length === 0) {
    return (
      <>
        <AppListSectionTitle title={t(tk.insights.categoryBreakdown.title)} />
        <AppFieldSection>
          <AppText variant="default">{t(tk.insights.categoryBreakdown.empty)}</AppText>
        </AppFieldSection>
      </>
    );
  }

  return (
    <>
      <AppListSectionTitle title={t(tk.insights.categoryBreakdown.title)} />
      <AppFieldSection>
        <AppListForEach data={result.value} keyExtractor={(item) => item.categoryId}>
          {({ item }) => <CategorySpendingCard item={item} budget={CategoryBudgets.find(budgets, item.categoryId)} />}
        </AppListForEach>
        {budgets.isSuccess && budgets.value.budgets.length > 0 && <BudgetPeriodNote period={budgets.value.period} explainsMarker />}
      </AppFieldSection>
    </>
  );
};
