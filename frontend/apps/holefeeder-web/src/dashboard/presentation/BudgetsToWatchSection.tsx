import { tk } from '@holefeeder/shared/core';
import { ListItem, ListItemButton, Stack, Typography } from '@mui/material';
import { Link } from 'react-router';
import { CategoryBudget } from '@/shared/domain/category-budget';
import { translate } from '@/shared/i18n/translate';
import { BudgetBar, BudgetFigures, BudgetPeriodNote, BudgetStatusText } from '@/shared/presentation/BudgetProgress';
import { Rows, Section } from '@/shared/presentation/Section';
import { useBudgetsToWatch } from '../api/use-budgets-to-watch';

const BudgetToWatch = ({ budget }: { budget: CategoryBudget }) => (
  <ListItem disablePadding>
    <ListItemButton component={Link} to="/insights/spending" data-testid="dashboard-budget-to-watch" sx={{ mx: -2, px: 2, py: 1.5 }}>
      <Stack spacing={0.5} sx={{ width: '100%', minWidth: 0 }}>
        <Stack direction="row" spacing={2} sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Typography noWrap sx={{ fontSize: 17, minWidth: 0 }}>
            {budget.name}
          </Typography>
          <BudgetStatusText label={CategoryBudget.label(budget)} size={15} />
        </Stack>
        <BudgetBar budget={budget} />
        <BudgetFigures budget={budget} />
      </Stack>
    </ListItemButton>
  </ListItem>
);

export const BudgetsToWatchSection = () => {
  const budgets = useBudgetsToWatch();
  if (!budgets.isSuccess || budgets.value.categories.length === 0) return null;

  return (
    <Stack spacing={1} data-testid="dashboard-budgets">
      <Section title={translate(tk.categoryBudgets.toWatch)} testID="dashboard-budgets-list">
        <Rows>
          {budgets.value.categories.map((budget) => (
            <BudgetToWatch key={budget.id} budget={budget} />
          ))}
        </Rows>
      </Section>
      <BudgetPeriodNote daysLeft={budgets.value.daysLeft} />
    </Stack>
  );
};
