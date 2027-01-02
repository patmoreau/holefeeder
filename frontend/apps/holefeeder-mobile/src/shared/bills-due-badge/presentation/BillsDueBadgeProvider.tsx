import React, { createContext } from 'react';
import { NotificationPermission } from '@/shared/notification-switch/core/notification-permission';
import { NotificationSwitch } from '@/shared/notification-switch/core/notification-switch';
import { useNotificationSwitch } from '@/shared/notification-switch/core/use-notification-switch';
import { AppStorage } from '@/shared/persistence/app-storage';

const APP_SETTINGS_BILLS_DUE_BADGE_KEY = 'app_settings_bills_due_badge';

export const BillsDueBadgeContext = createContext<NotificationSwitch | undefined>(undefined);

type BillsDueBadgeProviderProps = {
  children: React.ReactNode;
  storage: AppStorage;
  permission: NotificationPermission;
};

export const BillsDueBadgeProvider = ({ children, storage, permission }: BillsDueBadgeProviderProps) => {
  const state = useNotificationSwitch(APP_SETTINGS_BILLS_DUE_BADGE_KEY, storage, permission);

  return <BillsDueBadgeContext.Provider value={state}>{children}</BillsDueBadgeContext.Provider>;
};
