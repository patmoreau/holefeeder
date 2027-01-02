import { Logger, Result } from '@holefeeder/shared/core';
import * as Notifications from 'expo-notifications';
import { BudgetWarning } from '@/category-budgets/core/warn-about-budgets/budget-warning';
import { BudgetWarningSender, BudgetWarningSenderErrors } from '@/category-budgets/core/warn-about-budgets/budget-warning-sender';

const IDENTIFIER_PREFIX = 'budget-warning-';

const logger = Logger.create('BudgetWarningSenderWithExpoNotifications');

export type BudgetWarningText = { title: string; body: string };

export const showBudgetWarningsWhileOpen = () =>
  Notifications.setNotificationHandler({
    handleNotification: async ({ request }) => {
      const isBudgetWarning = request.identifier.startsWith(IDENTIFIER_PREFIX);
      return { shouldShowBanner: isBudgetWarning, shouldShowList: isBudgetWarning, shouldPlaySound: false, shouldSetBadge: false };
    },
  });

export const BudgetWarningSenderWithExpoNotifications = (describe: (warning: BudgetWarning) => BudgetWarningText): BudgetWarningSender => {
  const send = async (warning: BudgetWarning): Promise<Result<void>> => {
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: `${IDENTIFIER_PREFIX}${warning.budget.categoryId}`,
        content: describe(warning),
        trigger: null,
      });
      return Result.success();
    } catch (error) {
      if (error instanceof Error) logger.error(`${BudgetWarningSenderErrors.sendFailed}: `, error.message);
      return Result.failure([BudgetWarningSenderErrors.sendFailed]);
    }
  };

  return { send: send };
};
