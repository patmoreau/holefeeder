import { Result } from '@holefeeder/shared/core';
import { aPendingPayment } from '@/flows/core/pending-payments/__tests__/pending-payment-for-test';
import { PendingPaymentsRepositoryInMemory } from '@/flows/core/pending-payments/__tests__/pending-payments-repository-in-memory';
import { WatchPendingPaymentsUseCase } from '@/flows/core/pending-payments/watch-pending-payments/watch-pending-payments-use-case';

describe('WatchPendingPaymentsUseCase', () => {
  it('shows the most recently captured payment first, until unsubscribed', () => {
    const repository = PendingPaymentsRepositoryInMemory();
    const [first, second, third] = [aPendingPayment(), aPendingPayment(), aPendingPayment()];
    const onDataChange = jest.fn();
    repository.add(first);

    const unsubscribe = WatchPendingPaymentsUseCase(repository).query(onDataChange);
    repository.add(second);
    unsubscribe();
    repository.add(third);

    expect(onDataChange.mock.calls).toEqual([[Result.success([first])], [Result.success([second, first])]]);
  });
});
