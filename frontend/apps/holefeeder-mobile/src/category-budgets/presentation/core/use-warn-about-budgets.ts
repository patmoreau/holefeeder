import { Logger } from '@holefeeder/shared/core';
import { useEffect, useMemo } from 'react';
import { BudgetWarningSender } from '@/category-budgets/core/warn-about-budgets/budget-warning-sender';
import { WarnAboutBudgetsUseCase } from '@/category-budgets/core/warn-about-budgets/warn-about-budgets-use-case';
import { useBudgetWarnings } from '@/shared/budget-warnings/core/use-budget-warnings';
import { useRepositories } from '@/shared/repositories/core/use-repositories';
import { useCategoryBudgets } from './use-category-budgets';

const logger = Logger.create('useWarnAboutBudgets');

export const useWarnAboutBudgets = (sender: BudgetWarningSender) => {
  const budgets = useCategoryBudgets();
  const { enabled } = useBudgetWarnings();
  const { sentBudgetWarningsRepository } = useRepositories();
  const useCase = useMemo(() => WarnAboutBudgetsUseCase(sender, sentBudgetWarningsRepository), [sender, sentBudgetWarningsRepository]);

  useEffect(() => {
    if (!enabled || !budgets.isSuccess) return;

    useCase.execute(budgets.value).then((result) => {
      if (result.isFailure) logger.error('Error warning about budgets:', result.errors);
    });
  }, [enabled, budgets, useCase]);
};
