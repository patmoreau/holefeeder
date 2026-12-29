import { removePendingInvocationAsync, useAppIntents } from 'expo-app-intents';
import { PaymentCapturedConsumer } from '@/flows/events/payment-captured/payment-captured-consumer';
import { useRepositories } from '@/shared/repositories/core/use-repositories';

export const PaymentCapturedListener = () => {
  const { pendingPaymentRepository } = useRepositories();

  useAppIntents((pending) => PaymentCapturedConsumer(pendingPaymentRepository, removePendingInvocationAsync).consume(pending));

  return null;
};
