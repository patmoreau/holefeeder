import { act, renderHook } from '@testing-library/react-native';
import React from 'react';
import { aPendingPayment } from '@/flows/core/pending-payments/__tests__/pending-payment-for-test';
import { PendingPaymentsRepositoryInMemory } from '@/flows/core/pending-payments/__tests__/pending-payments-repository-in-memory';
import { usePendingPayments } from '@/flows/presentation/pending-payments/core/use-pending-payments';
import { RepositoryContextForTest } from '@/shared/repositories/__tests__/RepositoryContextForTest';

describe('usePendingPayments', () => {
  it('follows the pending payments, most recent first', async () => {
    const repository = PendingPaymentsRepositoryInMemory();
    const [first, second] = [aPendingPayment(), aPendingPayment()];
    repository.add(first);

    const { result } = await renderHook(() => usePendingPayments(), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <RepositoryContextForTest repositories={{ pendingPaymentRepository: repository }}>{children}</RepositoryContextForTest>
      ),
    });
    expect(result.current).toBeSuccessWithValue([first]);

    await act(async () => repository.add(second));
    expect(result.current).toBeSuccessWithValue([second, first]);
  });
});
