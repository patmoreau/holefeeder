import React, { createContext } from 'react';
import { NotificationPermission } from '@/shared/notification-switch/core/notification-permission';
import { NotificationSwitch } from '@/shared/notification-switch/core/notification-switch';
import { useNotificationSwitch } from '@/shared/notification-switch/core/use-notification-switch';
import { AppStorage } from '@/shared/persistence/app-storage';

const APP_SETTINGS_BUDGET_WARNINGS_KEY = 'app_settings_budget_warnings';

export const BudgetWarningsContext = createContext<NotificationSwitch | undefined>(undefined);

type BudgetWarningsProviderProps = {
  children: React.ReactNode;
  storage: AppStorage;
  permission: NotificationPermission;
};

export const BudgetWarningsProvider = ({ children, storage, permission }: BudgetWarningsProviderProps) => {
  const state = useNotificationSwitch(APP_SETTINGS_BUDGET_WARNINGS_KEY, storage, permission);

  return <BudgetWarningsContext.Provider value={state}>{children}</BudgetWarningsContext.Provider>;
};
