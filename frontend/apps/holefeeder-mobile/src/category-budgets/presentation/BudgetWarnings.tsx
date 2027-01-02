import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BudgetWarningSenderWithExpoNotifications,
  showBudgetWarningsWhileOpen,
} from '@/category-budgets/notifications/budget-warning-sender-with-expo-notifications';
import { useLocaleFormatter } from '@/shared/presentation/core/use-local-formatter';
import { BudgetWarningText } from './core/budget-warning-text';
import { useWarnAboutBudgets } from './core/use-warn-about-budgets';

showBudgetWarningsWhileOpen();

export const BudgetWarnings = () => {
  const { t } = useTranslation();
  const { currentLocale, currencyCode } = useLocaleFormatter();
  const sender = useMemo(
    () => BudgetWarningSenderWithExpoNotifications((warning) => BudgetWarningText.of(warning, { t, currentLocale, currencyCode })),
    [t, currentLocale, currencyCode]
  );

  useWarnAboutBudgets(sender);
  return null;
};
