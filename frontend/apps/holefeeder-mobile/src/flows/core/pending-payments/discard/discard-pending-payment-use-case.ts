import { Id, Result } from '@holefeeder/shared/core';
import { PendingPaymentsRepository } from '@/flows/core/pending-payments/pending-payments-repository';

export const DiscardPendingPaymentUseCase = (repository: PendingPaymentsRepository) => {
  const execute = (id: Id): Promise<Result<void>> => repository.remove(id);

  return { execute: execute };
};
