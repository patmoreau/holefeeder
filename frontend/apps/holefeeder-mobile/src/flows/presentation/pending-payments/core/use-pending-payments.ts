import { type AsyncResult, Result } from '@holefeeder/shared/core';
import { useEffect, useMemo, useState } from 'react';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';
import { WatchPendingPaymentsUseCase } from '@/flows/core/pending-payments/watch-pending-payments/watch-pending-payments-use-case';
import { useRepositories } from '@/shared/repositories/core/use-repositories';

export const usePendingPayments = (): AsyncResult<PendingPayment[]> => {
  const { pendingPaymentRepository } = useRepositories();
  const [payments, setPayments] = useState<AsyncResult<PendingPayment[]>>(Result.loading());

  const useCase = useMemo(() => WatchPendingPaymentsUseCase(pendingPaymentRepository), [pendingPaymentRepository]);

  useEffect(() => {
    const unsubscribe = useCase.query(setPayments);
    return () => unsubscribe();
  }, [useCase]);

  return payments;
};
