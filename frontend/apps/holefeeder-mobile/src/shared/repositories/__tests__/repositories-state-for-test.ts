import { AccountsRepositoryInMemory } from '@/accounts/core/__tests__/accounts-repository-for-test';
import { CategoryBudgetsRepositoryInMemory } from '@/category-budgets/__tests__/category-budgets-repository-in-memory';
import { SentBudgetWarningsRepositoryInMemory } from '@/category-budgets/__tests__/sent-budget-warnings-repository-in-memory';
import { CategoriesRepositoryInMemory } from '@/flows/core/categories/__tests__/categories-repository-for-test';
import { FlowsRepositoryInMemory } from '@/flows/core/flows/__tests__/flows-repository-in-memory';
import { PendingPaymentsRepositoryInMemory } from '@/flows/core/pending-payments/__tests__/pending-payments-repository-in-memory';
import { TagsRepositoryInMemory } from '@/flows/core/tags/__tests__/tags-repository-for-test';
import { SettingsRepositoryInMemory } from '@/settings/core/__tests__/settings-repository-for-test';
import { StoreItemsRepositoryInMemory } from '@/shared/__tests__/store-items-repository-for-test';
import { RepositoriesState } from '@/shared/repositories/core/repositories-state';
import { InsightsRepositoryInMemory } from '@/statistics/__tests__/insights-repository-in-memory';
import { SummaryRepositoryInMemory } from '@/summary/__tests__/summary-repository-in-memory';

const defaultRepositoriesState: RepositoriesState = {
  accountRepository: AccountsRepositoryInMemory(),
  categoryBudgetsRepository: CategoryBudgetsRepositoryInMemory(),
  categoryRepository: CategoriesRepositoryInMemory(),
  summaryRepository: SummaryRepositoryInMemory(),
  flowRepository: FlowsRepositoryInMemory(),
  insightsRepository: InsightsRepositoryInMemory(),
  pendingPaymentRepository: PendingPaymentsRepositoryInMemory(),
  sentBudgetWarningsRepository: SentBudgetWarningsRepositoryInMemory(),
  settingRepository: SettingsRepositoryInMemory(),
  storeItemRepository: StoreItemsRepositoryInMemory(),
  tagRepository: TagsRepositoryInMemory(),
};

export const aRepositoriesState = (overrides?: Partial<RepositoriesState>): RepositoriesState => ({
  ...defaultRepositoriesState,
  ...overrides,
});
