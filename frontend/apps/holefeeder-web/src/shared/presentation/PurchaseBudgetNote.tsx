import { tk } from '@holefeeder/shared/core';
import { Stack, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import { type PurchaseDetails, usePurchasePreview } from '../api/use-purchase-preview';
import { PurchasePreview } from '../domain/category-budget';
import { translate } from '../i18n/translate';
import { BudgetBar, BudgetStatusText } from './BudgetProgress';
import { currency } from './tone';

const TYPING_PAUSE = 250;

const useSettledAmount = (amount: string) => {
  const [settled, setSettled] = useState(amount);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(amount), TYPING_PAUSE);
    return () => clearTimeout(timer);
  }, [amount]);

  return settled;
};

export const PurchaseBudgetNote = ({ categoryId, date, amount }: PurchaseDetails) => {
  const preview = usePurchasePreview({ categoryId, date, amount: useSettledAmount(amount) });
  if (!preview.isSuccess) return null;

  const { outcome, before, after } = preview.value;
  if (!before || !after || before.id !== categoryId) return null;

  return (
    <Stack spacing={0.5} data-testid="new-transaction-budget">
      <BudgetBar budget={after} />
      <BudgetStatusText label={PurchasePreview.label(outcome, after)} />
      {outcome !== 'unchanged' && before.remaining > 0 && (
        <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
          {translate(tk.categoryBudgets.purchase.leftBefore, { amount: currency(before.remaining), budget: currency(before.budget) })}
        </Typography>
      )}
    </Stack>
  );
};
