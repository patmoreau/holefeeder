import { aRecentDate, anAmount, anId, aString } from '@holefeeder/shared/testkit';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';

const defaultPendingPayment = (): PendingPayment => ({
  id: anId(),
  date: aRecentDate(),
  amount: anAmount(),
  merchant: aString(),
  card: aString(),
});

export const aPendingPayment = (overrides?: Partial<PendingPayment>): PendingPayment => ({
  ...defaultPendingPayment(),
  ...overrides,
});
