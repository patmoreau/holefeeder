import { Logger, Result } from '@holefeeder/shared/core';
import * as Notifications from 'expo-notifications';
import { Linking } from 'react-native';
import {
  NotificationPermission,
  NotificationPermissionErrors,
  NotificationPermissionStatus,
  NotificationPermissionStatuses,
} from '@/shared/notification-switch/core/notification-permission';

const logger = Logger.create('NotificationPermissionWithExpoNotifications');

export type NotificationKind = 'badge' | 'alert';

const REQUESTS: Record<NotificationKind, Notifications.IosNotificationPermissionsRequest> = {
  badge: { allowAlert: false, allowBadge: true, allowSound: false },
  alert: { allowAlert: true, allowBadge: true, allowSound: true },
};

const isAllowed = (kind: NotificationKind, response: Notifications.NotificationPermissionsStatus): boolean =>
  (kind === 'badge' ? response.ios?.allowsBadge : response.ios?.allowsAlert) !== false;

const toStatus = (
  kind: NotificationKind,
  response: Notifications.NotificationPermissionsStatus,
  whenTurnedOff: NotificationPermissionStatus
): NotificationPermissionStatus => {
  if (response.status === 'undetermined') return NotificationPermissionStatuses.undetermined;
  if (response.status !== 'granted') return NotificationPermissionStatuses.denied;
  return isAllowed(kind, response) ? NotificationPermissionStatuses.granted : whenTurnedOff;
};

const attempt = async <T>(error: string, action: () => Promise<T>): Promise<Result<T>> => {
  try {
    return Result.success(await action());
  } catch (caught) {
    if (caught instanceof Error) {
      logger.error(`${error}: `, caught.message);
    }
    return Result.failure([error]);
  }
};

export const NotificationPermissionWithExpoNotifications = (kind: NotificationKind = 'badge'): NotificationPermission => {
  const status = async (): Promise<Result<NotificationPermissionStatus>> =>
    attempt(NotificationPermissionErrors.checkFailed, async () =>
      toStatus(
        kind,
        await Notifications.getPermissionsAsync(),
        kind === 'alert' ? NotificationPermissionStatuses.undetermined : NotificationPermissionStatuses.denied
      )
    );

  const request = async (): Promise<Result<NotificationPermissionStatus>> =>
    attempt(NotificationPermissionErrors.requestFailed, async () =>
      toStatus(kind, await Notifications.requestPermissionsAsync({ ios: REQUESTS[kind] }), NotificationPermissionStatuses.denied)
    );

  const openSettings = async (): Promise<Result<void>> =>
    attempt(NotificationPermissionErrors.openSettingsFailed, () => Linking.openSettings());

  return {
    status: status,
    request: request,
    openSettings: openSettings,
  };
};
