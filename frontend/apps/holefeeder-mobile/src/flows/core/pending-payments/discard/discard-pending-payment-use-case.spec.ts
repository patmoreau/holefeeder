import { aPendingPayment } from '@/flows/core/pending-payments/__tests__/pending-payment-for-test';
import { PendingPaymentsRepositoryInMemory } from '@/flows/core/pending-payments/__tests__/pending-payments-repository-in-memory';
import { DiscardPendingPaymentUseCase } from '@/flows/core/pending-payments/discard/discard-pending-payment-use-case';

describe('DiscardPendingPaymentUseCase', () => {
  it('removes only the discarded payment', async () => {
    const repository = PendingPaymentsRepositoryInMemory();
    const [declined, kept] = [aPendingPayment(), aPendingPayment()];
    repository.add(declined, kept);

    const result = await DiscardPendingPaymentUseCase(repository).execute(declined.id);

    expect(result).toBeSuccessWithValue(undefined);
    expect(repository.payments()).toEqual([kept]);
  });
});
