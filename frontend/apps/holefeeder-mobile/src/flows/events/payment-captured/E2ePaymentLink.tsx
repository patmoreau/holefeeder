import { Id, Logger } from '@holefeeder/shared/core';
import * as Linking from 'expo-linking';
import { useEffect } from 'react';
import { CapturePaymentUseCase } from '@/flows/core/pending-payments/capture/capture-payment-use-case';
import { E2ePayment } from '@/flows/events/payment-captured/e2e-payment';
import { useRepositories } from '@/shared/repositories/core/use-repositories';

const logger = Logger.create('E2ePaymentLink');

export const E2ePaymentLink = () => {
  const { pendingPaymentRepository } = useRepositories();

  useEffect(() => {
    const subscription = Linking.addEventListener('url', async ({ url }) => {
      const payment = E2ePayment.parseLink(url);
      if (!payment) return;

      const captured = await CapturePaymentUseCase(pendingPaymentRepository).execute({ ...payment, id: Id.newId(), capturedAt: Date.now() });
      if (captured.isFailure) logger.error('Could not capture the E2E payment', captured.errors);
    });
    return () => subscription.remove();
  }, [pendingPaymentRepository]);

  return null;
};
