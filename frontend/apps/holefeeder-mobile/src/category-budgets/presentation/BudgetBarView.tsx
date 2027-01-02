import { Platform } from 'react-native';
import { CategoryBudget } from '@/category-budgets/core/category-budget';
import { BudgetBar } from '@/modules/budget-bar';
import { useTheme } from '@/shared/theme/core/use-theme';
import { type BudgetTone, BudgetLabel } from './core/budget-label';

type Props = { budget: CategoryBudget };

export const BudgetBarView = ({ budget }: Props) => {
  const { theme } = useTheme();
  if (Platform.OS !== 'ios') return null;

  const colors: Record<BudgetTone, string> = {
    positive: theme.colors.positive,
    warning: theme.colors.secondary,
    negative: theme.colors.negative,
    neutral: theme.colors.icon,
  };

  return (
    <BudgetBar
      usedShare={budget.usedShare}
      elapsedShare={budget.elapsedShare}
      color={colors[BudgetLabel.of(budget).tone]}
      trackColor={theme.colors.separator}
      markerColor={theme.colors.text}
      style={{ height: 14 }}
    />
  );
};
