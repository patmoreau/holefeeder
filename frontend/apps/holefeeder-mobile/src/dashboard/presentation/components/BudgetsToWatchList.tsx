import { useTranslation } from 'react-i18next';
import { CategoryBudget } from '@/category-budgets/core/category-budget';
import { BudgetPeriodNote } from '@/category-budgets/presentation/BudgetPeriodNote';
import { useCategoryBudgets } from '@/category-budgets/presentation/core/use-category-budgets';
import { BudgetToWatchCard } from '@/dashboard/presentation/components/BudgetToWatchCard';
import { tk } from '@/i18n/translations';
import { AppFieldSection } from '@/shared/presentation/components/native/AppFieldSection';
import { AppListForEach } from '@/shared/presentation/components/native/AppListForEach';
import { AppListSectionTitle } from '@/shared/presentation/components/native/AppListSectionTitle';

const MOST_BUDGETS_SHOWN = 3;

export const BudgetsToWatchList = () => {
  const { t } = useTranslation();
  const result = useCategoryBudgets();

  if (!result.isSuccess) return null;

  const budgets = CategoryBudget.needingAttention(result.value.budgets, MOST_BUDGETS_SHOWN);
  if (budgets.length === 0) return null;

  return (
    <>
      <AppListSectionTitle title={t(tk.categoryBudgets.toWatch)} />
      <AppFieldSection>
        <AppListForEach data={budgets} keyExtractor={(budget) => budget.categoryId}>
          {({ item }) => <BudgetToWatchCard budget={item} />}
        </AppListForEach>
        <BudgetPeriodNote period={result.value.period} />
      </AppFieldSection>
    </>
  );
};
