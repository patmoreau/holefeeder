import { type AsyncResult, Result } from '@holefeeder/shared/core';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';
import { PendingPaymentsRepository } from '@/flows/core/pending-payments/pending-payments-repository';

export const WatchPendingPaymentsUseCase = (repository: PendingPaymentsRepository) => {
  const query = (onDataChange: (result: AsyncResult<PendingPayment[]>) => void) =>
    repository.watch((result) => onDataChange(result.isSuccess ? Result.success([...result.value].reverse()) : result));

  return { query: query };
};
