import { getPendingInvocationsAsync, removePendingInvocationAsync, useAppIntents } from 'expo-app-intents';
import { PaymentCapturedConsumer } from '@/flows/events/payment-captured/payment-captured-consumer';
import { useOpenCapturedPayment } from '@/flows/events/payment-captured/use-open-captured-payment';
import { useRepositories } from '@/shared/repositories/core/use-repositories';

export const PaymentCapturedListener = () => {
  const { pendingPaymentRepository } = useRepositories();
  const { consume } = PaymentCapturedConsumer(pendingPaymentRepository, removePendingInvocationAsync);

  useAppIntents(consume);
  useOpenCapturedPayment(pendingPaymentRepository, async () => consume(await getPendingInvocationsAsync().catch(() => [])));

  return null;
};
