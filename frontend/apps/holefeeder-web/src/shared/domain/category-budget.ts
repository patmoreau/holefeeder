import { tk } from '@holefeeder/shared/core';

export type BudgetStatus = 'onTrack' | 'watch' | 'used' | 'overExpected' | 'over';

export type CategoryBudget = {
  id: string;
  name: string;
  budget: number;
  upcoming: number;
  used: number;
  remaining: number;
  excess: number;
  usedPercentage: number;
  elapsedPercentage: number;
  status: BudgetStatus;
};

export type CurrentBudgets = { daysLeft: number; categories: CategoryBudget[] };

export type PurchaseOutcome = 'notTracked' | 'unchanged' | 'leaves' | 'usesAll' | 'exceeds' | 'exceedsMore';

export type PurchasePreview = { outcome: PurchaseOutcome; before: CategoryBudget | null; after: CategoryBudget | null };

export type BudgetTone = 'positive' | 'warning' | 'negative';

export type BudgetLabel = { key: string; amount: number; tone: BudgetTone };

type Raw = Record<string, unknown>;

const validBudget = (value: Raw): CategoryBudget => ({
  id: value.id as string,
  name: value.name as string,
  budget: value.budget as number,
  upcoming: value.upcoming as number,
  used: value.used as number,
  remaining: value.remaining as number,
  excess: value.excess as number,
  usedPercentage: value.usedPercentage as number,
  elapsedPercentage: value.elapsedPercentage as number,
  status: value.status as BudgetStatus,
});

const tones: Record<BudgetStatus, BudgetTone> = {
  onTrack: 'positive',
  watch: 'warning',
  used: 'warning',
  overExpected: 'negative',
  over: 'negative',
};

const statusLabel = (budget: CategoryBudget): BudgetLabel => {
  const tone = tones[budget.status];
  switch (budget.status) {
    case 'used':
      return { key: tk.categoryBudgets.used, amount: 0, tone };
    case 'overExpected':
      return { key: tk.categoryBudgets.overExpected, amount: budget.excess, tone };
    case 'over':
      return { key: tk.categoryBudgets.over, amount: budget.excess, tone };
    default:
      return { key: tk.categoryBudgets.left, amount: budget.remaining, tone };
  }
};

const purchaseLabel = (outcome: PurchaseOutcome, after: CategoryBudget): BudgetLabel => {
  const tone = tones[after.status];
  switch (outcome) {
    case 'leaves':
      return { key: tk.categoryBudgets.purchase.leaves, amount: after.remaining, tone };
    case 'usesAll':
      return { key: tk.categoryBudgets.purchase.usesAll, amount: 0, tone };
    case 'exceeds':
      return { key: tk.categoryBudgets.purchase.exceeds, amount: after.excess, tone };
    case 'exceedsMore':
      return { key: tk.categoryBudgets.purchase.exceedsMore, amount: after.excess, tone };
    default:
      return statusLabel(after);
  }
};

export const CategoryBudget = { label: statusLabel };

export const CurrentBudgets = {
  valid: (value: Raw): CurrentBudgets => ({
    daysLeft: (value.period as Raw).daysLeft as number,
    categories: (value.categories as Raw[]).map(validBudget),
  }),
};

export const PurchasePreview = {
  valid: (value: Raw): PurchasePreview => ({
    outcome: value.outcome as PurchaseOutcome,
    before: value.before ? validBudget(value.before as Raw) : null,
    after: value.after ? validBudget(value.after as Raw) : null,
  }),
  label: purchaseLabel,
};
