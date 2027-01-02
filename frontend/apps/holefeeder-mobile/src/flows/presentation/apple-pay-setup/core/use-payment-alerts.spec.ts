import { act, renderHook } from '@testing-library/react-native';
import { usePaymentAlerts } from '@/flows/presentation/apple-pay-setup/core/use-payment-alerts';
import { NotificationPermissionInMemory } from '@/shared/notification-switch/__tests__/notification-permission-in-memory';
import { NotificationPermissionStatuses } from '@/shared/notification-switch/core/notification-permission';

describe('usePaymentAlerts', () => {
  let permission: NotificationPermissionInMemory;

  const render = async () => {
    const hook = await renderHook(() => usePaymentAlerts(permission));
    await act(async () => {});
    return hook;
  };

  beforeEach(() => {
    permission = NotificationPermissionInMemory();
  });

  it('shows whether alerts are allowed', async () => {
    permission.withStatus(NotificationPermissionStatuses.granted);

    const { result } = await render();

    expect(result.current.status).toBe(NotificationPermissionStatuses.granted);
  });

  it('asks for alerts and shows the answer', async () => {
    permission.answersRequestWith(NotificationPermissionStatuses.denied);
    const { result } = await render();
    expect(result.current.status).toBe(NotificationPermissionStatuses.undetermined);

    await act(async () => result.current.allow());

    expect(permission.requestCount()).toBe(1);
    expect(result.current.status).toBe(NotificationPermissionStatuses.denied);
  });

  it('opens the iOS settings', async () => {
    const { result } = await render();

    await act(async () => result.current.openSettings());

    expect(permission.openSettingsCount()).toBe(1);
  });
});
