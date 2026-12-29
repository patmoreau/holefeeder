import { Logger } from '@holefeeder/shared/core';
import { AppIntentInvocation } from 'expo-app-intents';
import { CapturePaymentUseCase } from '@/flows/core/pending-payments/capture/capture-payment-use-case';
import { PendingPaymentsRepository } from '@/flows/core/pending-payments/pending-payments-repository';

const LOG_PAYMENT = 'logPayment';

const logger = Logger.create('PaymentCapturedConsumer');

export const PaymentCapturedConsumer = (repository: PendingPaymentsRepository, remove: (id: string) => Promise<void>) => {
  const consume = async (invocations: AppIntentInvocation[]): Promise<void> => {
    for (const { id, params, createdAt } of invocations.filter(({ name }) => name === LOG_PAYMENT)) {
      const { amount, merchant, card } = params;
      const captured = await CapturePaymentUseCase(repository).execute({ id, amount, merchant, card, capturedAt: createdAt });
      if (captured.isFailure) {
        logger.error('Could not keep a captured payment', captured.errors);
        continue;
      }
      await remove(id);
    }
  };

  return { consume: consume };
};
