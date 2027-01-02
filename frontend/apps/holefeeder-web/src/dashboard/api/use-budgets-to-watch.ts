import { today } from '@holefeeder/shared/core';
import { useApiQuery } from '@/shared/api/use-api-query';
import { CurrentBudgets } from '@/shared/domain/category-budget';

export const useBudgetsToWatch = () => useApiQuery(`/api/v2/category-budgets/to-watch?asOfDate=${today()}`, CurrentBudgets.valid);
