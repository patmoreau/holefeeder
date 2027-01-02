import { DateIntervalTypes, Logger, loggerFactoryForNoop, Money, Result, today } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { BudgetWarningSenderInMemory } from '@/category-budgets/__tests__/budget-warning-sender-in-memory';
import { aCategoryAmounts } from '@/category-budgets/__tests__/category-amounts-for-test';
import { CategoryBudgetsRepositoryInMemory } from '@/category-budgets/__tests__/category-budgets-repository-in-memory';
import { SentBudgetWarningsRepositoryInMemory } from '@/category-budgets/__tests__/sent-budget-warnings-repository-in-memory';
import { AppStorageInMemory } from '@/shared/__tests__/app-storage-in-memory';
import { useBudgetWarnings } from '@/shared/budget-warnings/core/use-budget-warnings';
import { BudgetWarningsProvider } from '@/shared/budget-warnings/presentation/BudgetWarningsProvider';
import { NotificationPermissionInMemory } from '@/shared/notification-switch/__tests__/notification-permission-in-memory';
import { NotificationPermissionStatuses } from '@/shared/notification-switch/core/notification-permission';
import { RepositoryContextForTest } from '@/shared/repositories/__tests__/RepositoryContextForTest';
import { TodayProvider } from '@/shared/today/presentation/TodayProvider';
import { useWarnAboutBudgets } from './use-warn-about-budgets';

const mockUseSettings = jest.fn();
jest.mock('@/shared/presentation/core/use-settings', () => ({
  useSettings: () => mockUseSettings(),
}));

const BUDGET_WARNINGS_KEY = 'app_settings_budget_warnings';

describe('useWarnAboutBudgets', () => {
  let storage: AppStorageInMemory;
  let permission: NotificationPermissionInMemory;
  let sender: BudgetWarningSenderInMemory;
  let categoryBudgetsRepository: CategoryBudgetsRepositoryInMemory;
  let sentBudgetWarningsRepository: SentBudgetWarningsRepositoryInMemory;

  const createHook = async () =>
    renderHook(
      () => {
        useWarnAboutBudgets(sender);
        return useBudgetWarnings();
      },
      {
        wrapper: ({ children }: { children: React.ReactNode }) => (
          <TodayProvider>
            <BudgetWarningsProvider storage={storage} permission={permission}>
              <RepositoryContextForTest repositories={{ categoryBudgetsRepository, sentBudgetWarningsRepository }}>
                {children}
              </RepositoryContextForTest>
            </BudgetWarningsProvider>
          </TodayProvider>
        ),
      }
    );

  beforeEach(() => {
    storage = AppStorageInMemory();
    permission = NotificationPermissionInMemory();
    permission.withStatus(NotificationPermissionStatuses.granted);
    sender = BudgetWarningSenderInMemory();
    categoryBudgetsRepository = CategoryBudgetsRepositoryInMemory();
    sentBudgetWarningsRepository = SentBudgetWarningsRepositoryInMemory();
    categoryBudgetsRepository.add(aCategoryAmounts({ categoryName: 'Loisirs', budgetAmount: Money.valid(100), spentAmount: Money.valid(140) }));
    mockUseSettings.mockReturnValue(
      Result.success(aSettings({ effectiveDate: today(), intervalType: DateIntervalTypes.monthly, frequency: 1 }))
    );
  });

  it('warns about a category over its budget when switched on', async () => {
    storage.setString(BUDGET_WARNINGS_KEY, 'true');

    await createHook();

    await waitFor(() => expect(sender.sent()).toEqual([{ category: 'Loisirs', level: 'over' }]));
  });

  it('stays silent until switched on', async () => {
    const { result } = await createHook();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(sender.sent()).toEqual([]);

    await act(async () => result.current.setEnabled(true));

    await waitFor(() => expect(sender.sent()).toHaveLength(1));
  });

  it('stays silent when iOS refuses notifications', async () => {
    storage.setString(BUDGET_WARNINGS_KEY, 'true');
    permission.withStatus(NotificationPermissionStatuses.denied);

    const { result } = await createHook();

    await waitFor(() => expect(result.current.denied).toBe(true));
    expect(sender.sent()).toEqual([]);
  });

  it('does not repeat a warning after a restart', async () => {
    storage.setString(BUDGET_WARNINGS_KEY, 'true');
    const first = await createHook();
    await waitFor(() => expect(sender.sent()).toHaveLength(1));
    await act(async () => first.unmount());

    const second = await createHook();

    await waitFor(() => expect(second.result.current.enabled).toBe(true));
    expect(sender.sent()).toHaveLength(1);
  });

  it('logs and keeps running when a warning cannot be sent', async () => {
    const errors: unknown[][] = [];
    Logger.setLoggerFactory(() => ({ debug: () => {}, info: () => {}, warn: () => {}, error: (...args: unknown[]) => errors.push(args) }));
    storage.setString(BUDGET_WARNINGS_KEY, 'true');
    sender.isFailing(true);

    await createHook();

    await waitFor(() => expect(errors).toContainEqual([expect.any(String), ['send-budget-warning-failed']]));
    Logger.setLoggerFactory(loggerFactoryForNoop);
  });
});
