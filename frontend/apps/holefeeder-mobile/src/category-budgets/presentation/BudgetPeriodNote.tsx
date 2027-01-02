import { useTranslation } from 'react-i18next';
import { BudgetPeriod } from '@/category-budgets/core/budget-period';
import { tk } from '@/i18n/translations';
import { AppFieldSectionFooter } from '@/shared/presentation/components/native/AppFieldSectionFooter';
import { AppText } from '@/shared/presentation/components/native/AppText';

type Props = { period: BudgetPeriod };

export const BudgetPeriodNote = ({ period }: Props) => {
  const { t } = useTranslation();
  const timeLeft = period.daysLeft > 0 ? t(tk.categoryBudgets.daysLeft, { count: period.daysLeft }) : t(tk.categoryBudgets.lastDay);

  return (
    <AppFieldSectionFooter>
      <AppText variant="footnote">{`${timeLeft} ${t(tk.categoryBudgets.markerNote)}`}</AppText>
    </AppFieldSectionFooter>
  );
};
