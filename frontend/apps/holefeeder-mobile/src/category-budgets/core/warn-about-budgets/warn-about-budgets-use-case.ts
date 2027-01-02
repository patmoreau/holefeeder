import { Result } from '@holefeeder/shared/core';
import { CategoryBudget } from '../category-budget';
import { type CategoryBudgets } from '../watch-category-budgets/watch-category-budgets-use-case';
import { BudgetWarning } from './budget-warning';
import { BudgetWarningSender } from './budget-warning-sender';
import { SentBudgetWarning, SentBudgetWarningsRepository } from './sent-budget-warnings-repository';

const isCoveredBy = (sent: SentBudgetWarning[], { budget, level }: BudgetWarning): boolean =>
  sent.some((warning) => warning.categoryId === budget.categoryId && (warning.level === level || warning.level === 'over'));

export const WarnAboutBudgetsUseCase = (sender: BudgetWarningSender, repository: SentBudgetWarningsRepository) => {
  const release = (warning: BudgetWarning) => {
    const sent = repository.find(warning.period.start);
    if (!sent.isSuccess) return;
    repository.save(
      warning.period.start,
      sent.value.filter(({ categoryId, level }) => categoryId !== warning.budget.categoryId || level !== warning.level)
    );
  };

  const sendOnce = async (warning: BudgetWarning): Promise<Result<void>> => {
    const sent = repository.find(warning.period.start);
    if (!sent.isSuccess) return Result.failure(sent.errors ?? []);
    if (isCoveredBy(sent.value, warning)) return Result.success();

    const claimed = repository.save(warning.period.start, [...sent.value, { categoryId: warning.budget.categoryId, level: warning.level }]);
    if (!claimed.isSuccess) return claimed;

    const delivered = await sender.send(warning);
    if (!delivered.isSuccess) release(warning);
    return delivered;
  };

  const execute = async ({ period, budgets }: CategoryBudgets): Promise<Result<void>> => {
    for (const budget of CategoryBudget.needingAttention(budgets)) {
      const result = await sendOnce(BudgetWarning.of(budget, period));
      if (!result.isSuccess) return result;
    }
    return Result.success();
  };

  return { execute: execute };
};
