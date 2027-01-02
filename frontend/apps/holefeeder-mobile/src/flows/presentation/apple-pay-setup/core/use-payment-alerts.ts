import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import {
  NotificationPermission,
  NotificationPermissionStatus,
  NotificationPermissionStatuses,
} from '@/shared/notification-switch/core/notification-permission';

export const usePaymentAlerts = (permission: NotificationPermission) => {
  const [status, setStatus] = useState<NotificationPermissionStatus>(NotificationPermissionStatuses.undetermined);

  useEffect(() => {
    const refresh = async () => {
      const current = await permission.status();
      if (current.isSuccess) setStatus(current.value);
    };
    refresh();
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') refresh();
    });
    return () => subscription.remove();
  }, [permission]);

  const allow = async () => {
    const requested = await permission.request();
    if (requested.isSuccess) setStatus(requested.value);
  };

  const openSettings = async () => {
    await permission.openSettings();
  };

  return { status: status, allow: allow, openSettings: openSettings };
};
