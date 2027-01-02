import { StoreItemsRepository } from '@holefeeder/shared/core';
import { AccountsRepository } from '@/accounts/core/accounts-repository';
import { CategoryBudgetsRepository } from '@/category-budgets/core/category-budgets-repository';
import { SentBudgetWarningsRepository } from '@/category-budgets/core/warn-about-budgets/sent-budget-warnings-repository';
import { CategoriesRepository } from '@/flows/core/categories/categories-repository';
import { FlowsRepository } from '@/flows/core/flows/flows-repository';
import { PendingPaymentsRepository } from '@/flows/core/pending-payments/pending-payments-repository';
import { TagsRepository } from '@/flows/core/tags/tags-repository';
import { SettingRepository } from '@/settings/core/setting-repository';
import { InsightsRepository } from '@/statistics/core/insights-repository';
import { SummaryRepository } from '@/summary/core/summary-repository';

export type RepositoriesState = {
  accountRepository: AccountsRepository;
  categoryBudgetsRepository: CategoryBudgetsRepository;
  categoryRepository: CategoriesRepository;
  summaryRepository: SummaryRepository;
  flowRepository: FlowsRepository;
  insightsRepository: InsightsRepository;
  pendingPaymentRepository: PendingPaymentsRepository;
  sentBudgetWarningsRepository: SentBudgetWarningsRepository;
  settingRepository: SettingRepository;
  storeItemRepository: StoreItemsRepository;
  tagRepository: TagsRepository;
};
