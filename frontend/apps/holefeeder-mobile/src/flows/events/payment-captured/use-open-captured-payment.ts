import { Id } from '@holefeeder/shared/core';
import { clearLastNotificationResponse, useLastNotificationResponse } from 'expo-notifications';
import { router, useSegments } from 'expo-router';
import { useEffect, useEffectEvent } from 'react';
import { PendingPaymentsRepository } from '@/flows/core/pending-payments/pending-payments-repository';

const NOTIFICATION_PREFIX = 'pending-payment-';
const PROTECTED_GROUP = '(app)';

const isPending = (repository: PendingPaymentsRepository, id: Id): boolean => {
  let pending = false;
  const unsubscribe = repository.watch((payments) => {
    pending = payments.isSuccess && payments.value.some((payment) => payment.id === id);
  });
  unsubscribe();
  return pending;
};

export const useOpenCapturedPayment = (repository: PendingPaymentsRepository, receiveCaptured: () => Promise<void>) => {
  const identifier = useLastNotificationResponse()?.notification.request.identifier;
  const isProtectedStackMounted = useSegments()[0] === PROTECTED_GROUP;

  const open = useEffectEvent(async (id: Id) => {
    clearLastNotificationResponse();
    await receiveCaptured();
    if (isPending(repository, id)) router.push({ pathname: '/(app)/Purchase', params: { pendingPaymentId: id } });
  });

  useEffect(() => {
    if (!isProtectedStackMounted || !identifier?.startsWith(NOTIFICATION_PREFIX)) return;
    open(Id.valid(identifier.slice(NOTIFICATION_PREFIX.length)));
  }, [identifier, isProtectedStackMounted]);
};
