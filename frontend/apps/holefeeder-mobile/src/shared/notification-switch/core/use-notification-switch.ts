import { Logger } from '@holefeeder/shared/core';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  NotificationPermission,
  NotificationPermissionStatus,
  NotificationPermissionStatuses,
} from '@/shared/notification-switch/core/notification-permission';
import { NotificationSwitch } from '@/shared/notification-switch/core/notification-switch';
import { AppStorage } from '@/shared/persistence/app-storage';

const logger = Logger.create('useNotificationSwitch');

export const useNotificationSwitch = (key: string, storage: AppStorage, permission: NotificationPermission): NotificationSwitch => {
  const [saved, setSaved] = useState<boolean>(() => storage.getString(key) === 'true');
  const [status, setStatus] = useState<NotificationPermissionStatus>(NotificationPermissionStatuses.undetermined);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const refresh = () =>
      permission.status().then((result) => {
        if (result.isSuccess) setStatus(result.value);
        else logger.error('Error checking notification permission:', result.errors);
        setIsLoading(false);
      });
    refresh();
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') refresh();
    });
    return () => subscription.remove();
  }, [permission]);

  const save = (value: boolean) => {
    storage.setString(key, String(value));
    setSaved(value);
  };

  const allow = async (): Promise<NotificationPermissionStatus | undefined> => {
    const current = await permission.status();
    if (current.isSuccess && current.value === NotificationPermissionStatuses.granted) return current.value;
    const requested = await permission.request();
    return requested.isSuccess ? requested.value : undefined;
  };

  const setEnabled = async (value: boolean) => {
    if (!value) {
      save(false);
      return;
    }
    const allowed = await allow();
    if (allowed === undefined) return;
    setStatus(allowed);
    if (allowed === NotificationPermissionStatuses.granted) save(true);
  };

  return {
    enabled: saved && status === NotificationPermissionStatuses.granted,
    isLoading: isLoading,
    denied: status === NotificationPermissionStatuses.denied,
    setEnabled: setEnabled,
    openSettings: async () => {
      await permission.openSettings();
    },
  };
};
