import { LocalFormatter, tk } from '@holefeeder/shared/core';
import { Box, Stack, Typography } from '@mui/material';
import { type BudgetLabel, type BudgetTone, CategoryBudget } from '../domain/category-budget';
import { Language } from '../i18n/language';
import { translate } from '../i18n/translate';
import { currency } from './tone';

const barColor: Record<BudgetTone, string> = { positive: 'success.main', warning: 'warning.light', negative: 'error.main' };
const textColor: Record<BudgetTone, string> = { positive: 'success.main', warning: 'warning.main', negative: 'error.main' };

export const BudgetBar = ({ budget }: { budget: CategoryBudget }) => (
  <Box aria-hidden sx={{ position: 'relative', height: 14, width: '100%' }}>
    <Box sx={{ position: 'absolute', inset: '4px 0', borderRadius: 9999, bgcolor: 'divider', overflow: 'hidden' }}>
      <Box sx={{ height: '100%', width: `${Math.min(100, budget.usedPercentage)}%`, bgcolor: barColor[CategoryBudget.label(budget).tone] }} />
    </Box>
    <Box
      sx={{
        position: 'absolute',
        insetBlock: 0,
        left: `${budget.elapsedPercentage}%`,
        width: 2,
        transform: 'translateX(-50%)',
        bgcolor: 'text.primary',
      }}
    />
  </Box>
);

export const BudgetStatusText = ({ label, size = 13 }: { label: BudgetLabel; size?: number }) => (
  <Typography data-testid="budget-status" sx={{ fontSize: size, fontWeight: 600, color: textColor[label.tone] }}>
    {translate(label.key, { amount: currency(label.amount) })}
  </Typography>
);

const Detail = ({ children }: { children: string }) => <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>{children}</Typography>;

export const BudgetFigures = ({ budget }: { budget: CategoryBudget }) => (
  <>
    <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
      <Detail>{translate(tk.categoryBudgets.amountOfBudget, { used: currency(budget.used), budget: currency(budget.budget) })}</Detail>
      <Detail>{LocalFormatter.percent(budget.usedPercentage, Language.locale())}</Detail>
    </Stack>
    {budget.upcoming > 0 && <Detail>{translate(tk.categoryBudgets.upcoming, { amount: currency(budget.upcoming) })}</Detail>}
  </>
);

export const BudgetProgress = ({ budget }: { budget: CategoryBudget }) => (
  <Stack spacing={0.5}>
    <BudgetStatusText label={CategoryBudget.label(budget)} />
    <BudgetBar budget={budget} />
    <BudgetFigures budget={budget} />
  </Stack>
);

export const BudgetPeriodNote = ({ daysLeft, explainsMarker = false }: { daysLeft: number; explainsMarker?: boolean }) => {
  const timeLeft = daysLeft > 0 ? translate(tk.categoryBudgets.daysLeft, { count: daysLeft }) : translate(tk.categoryBudgets.lastDay);
  return (
    <Typography data-testid="budget-period" sx={{ fontSize: 13, color: 'text.secondary' }}>
      {explainsMarker ? `${timeLeft} ${translate(tk.categoryBudgets.markerNote)}` : timeLeft}
    </Typography>
  );
};
