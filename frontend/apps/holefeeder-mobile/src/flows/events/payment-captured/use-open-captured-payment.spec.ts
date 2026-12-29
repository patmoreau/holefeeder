import { Id } from '@holefeeder/shared/core';
import { act, renderHook } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { aPendingPayment } from '@/flows/core/pending-payments/__tests__/pending-payment-for-test';
import { PendingPaymentsRepositoryInMemory } from '@/flows/core/pending-payments/__tests__/pending-payments-repository-in-memory';
import { useOpenCapturedPayment } from '@/flows/events/payment-captured/use-open-captured-payment';

const mockSegments = jest.fn<string[], []>();
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useSegments: () => mockSegments(),
}));

const useLastNotificationResponse = jest.mocked(Notifications.useLastNotificationResponse);

const aTapOn = (identifier: string) => ({ notification: { request: { identifier: identifier } } }) as Notifications.NotificationResponse;

describe('useOpenCapturedPayment', () => {
  const payment = aPendingPayment();
  let repository: PendingPaymentsRepositoryInMemory;
  let receiveCaptured: jest.Mock;

  const render = () => renderHook(() => useOpenCapturedPayment(repository, receiveCaptured));
  const settle = () => act(async () => {});

  beforeEach(() => {
    jest.clearAllMocks();
    mockSegments.mockReturnValue(['(app)', '(tabs)']);
    repository = PendingPaymentsRepositoryInMemory();
    receiveCaptured = jest.fn().mockResolvedValue(undefined);
  });

  it('opens the payment of a tapped notification, even when it is still in the queue', async () => {
    useLastNotificationResponse.mockReturnValue(aTapOn(`pending-payment-${payment.id}`));
    receiveCaptured.mockImplementation(async () => repository.add(payment));

    await render();
    await settle();

    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith({ pathname: '/(app)/Purchase', params: { pendingPaymentId: payment.id } });
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
  });

  it('stays where it is when the payment is no longer pending', async () => {
    useLastNotificationResponse.mockReturnValue(aTapOn(`pending-payment-${Id.newId()}`));
    repository.add(payment);

    await render();
    await settle();

    expect(router.push).not.toHaveBeenCalled();
    expect(Notifications.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
  });

  it.each([undefined, null, aTapOn('due-badge-2026-12-29')])('ignores anything but a payment notification', async (response) => {
    useLastNotificationResponse.mockReturnValue(response);

    await render();
    await settle();

    expect(receiveCaptured).not.toHaveBeenCalled();
    expect(Notifications.clearLastNotificationResponse).not.toHaveBeenCalled();
  });

  it('waits for the signed-in screens to show', async () => {
    useLastNotificationResponse.mockReturnValue(aTapOn(`pending-payment-${payment.id}`));
    repository.add(payment);
    mockSegments.mockReturnValue([]);

    const { rerender } = await render();
    await settle();
    expect(router.push).not.toHaveBeenCalled();

    mockSegments.mockReturnValue(['(app)', '(tabs)']);
    await rerender(undefined);
    await settle();
    expect(router.push).toHaveBeenCalledTimes(1);
  });
});
