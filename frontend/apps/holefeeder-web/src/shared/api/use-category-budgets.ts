import { today } from '@holefeeder/shared/core';
import { useApiQuery } from '@/shared/api/use-api-query';
import { CurrentBudgets } from '../domain/category-budget';

export const useCategoryBudgets = () => useApiQuery(`/api/v2/category-budgets?asOfDate=${today()}`, CurrentBudgets.valid);
