import { AbstractPowerSyncDatabase } from '@powersync/common';
import React, { createContext, ReactNode, useMemo } from 'react';
import { AccountsRepositoryInPowersync } from '@/accounts/persistence/accounts-repository-in-powersync';
import { CategoryBudgetsRepositoryInPowersync } from '@/category-budgets/persistence/category-budgets-repository-in-powersync';
import { SentBudgetWarningsRepositoryInAppStorage } from '@/category-budgets/persistence/sent-budget-warnings-repository-in-app-storage';
import { CategoriesRepositoryInPowersync } from '@/flows/persistence/categories-repository-in-powersync';
import { FlowsRepositoryInPowersync } from '@/flows/persistence/flows-repository-in-powersync';
import { PendingPaymentsRepositoryInAppStorage } from '@/flows/persistence/pending-payments-repository-in-app-storage';
import { TagsRepositoryInPowersync } from '@/flows/persistence/tags-repository-in-powersync';
import { SettingRepositoryInPowersync } from '@/settings/persistence/setting-repository-in-powersync';
import { AppStorage } from '@/shared/persistence/app-storage';
import { StoreItemsRepositoryInPowersync } from '@/shared/persistence/store-items-repository-in-powersync';
import { RepositoriesState } from '@/shared/repositories/core/repositories-state';
import { InsightsRepositoryInPowersync } from '@/statistics/persistence/insights-repository-in-powersync';
import { SummaryRepositoryInPowersync } from '@/summary/persistence/summary-repository-in-powersync';

export const RepositoryContext = createContext<RepositoriesState | undefined>(undefined);

type RepositoryProviderProps = {
  children: ReactNode;
  database: AbstractPowerSyncDatabase;
  storage: AppStorage;
  userId: string;
};

export const RepositoryProvider = ({ children, database, storage, userId }: RepositoryProviderProps) => {
  const syncedRepositories = useMemo(
    () => ({
      accountRepository: AccountsRepositoryInPowersync(database),
      categoryBudgetsRepository: CategoryBudgetsRepositoryInPowersync(database),
      categoryRepository: CategoriesRepositoryInPowersync(database),
      summaryRepository: SummaryRepositoryInPowersync(database),
      flowRepository: FlowsRepositoryInPowersync(database),
      insightsRepository: InsightsRepositoryInPowersync(database),
      settingRepository: SettingRepositoryInPowersync(database),
      storeItemRepository: StoreItemsRepositoryInPowersync(database),
      tagRepository: TagsRepositoryInPowersync(database),
    }),
    [database]
  );
  const repositories = useMemo<RepositoriesState>(
    () => ({
      ...syncedRepositories,
      pendingPaymentRepository: PendingPaymentsRepositoryInAppStorage(storage, userId),
      sentBudgetWarningsRepository: SentBudgetWarningsRepositoryInAppStorage(storage, userId),
    }),
    [syncedRepositories, storage, userId]
  );
  return <RepositoryContext.Provider value={repositories}>{children}</RepositoryContext.Provider>;
};
