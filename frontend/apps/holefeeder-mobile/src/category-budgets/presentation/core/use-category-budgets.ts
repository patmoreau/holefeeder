import { type AsyncResult, DefaultSettings, Result } from '@holefeeder/shared/core';
import { useEffect, useMemo, useState } from 'react';
import { CategoryBudgets, WatchCategoryBudgetsUseCase } from '@/category-budgets/core/watch-category-budgets/watch-category-budgets-use-case';
import { useSettings } from '@/shared/presentation/core/use-settings';
import { useRepositories } from '@/shared/repositories/core/use-repositories';
import { useToday } from '@/shared/today/core/use-today';

export const useCategoryBudgets = (): AsyncResult<CategoryBudgets> => {
  const { categoryBudgetsRepository, flowRepository } = useRepositories();
  const settingsResult = useSettings();
  const asOf = useToday();
  const [budgets, setBudgets] = useState<AsyncResult<CategoryBudgets>>(Result.loading());

  const settings = useMemo(() => (settingsResult.isSuccess ? settingsResult.value : DefaultSettings), [settingsResult]);

  const useCase = useMemo(
    () => (settingsResult.isLoading ? null : WatchCategoryBudgetsUseCase(settings, categoryBudgetsRepository, flowRepository, asOf)),
    [settingsResult.isLoading, settings, categoryBudgetsRepository, flowRepository, asOf]
  );

  useEffect(() => useCase?.watch(setBudgets), [useCase]);

  return budgets;
};
