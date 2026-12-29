import { Id, Result } from '@holefeeder/shared/core';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';
import { PendingPaymentsRepository } from '@/flows/core/pending-payments/pending-payments-repository';

export type ApprovedPurchase = {
  accountId: Id;
  categoryId?: Id;
};

export const ApprovePendingPaymentUseCase = (repository: PendingPaymentsRepository) => {
  const execute = async <T>(payment: PendingPayment, purchase: ApprovedPurchase, record: () => Promise<Result<T>>): Promise<Result<T>> => {
    const recorded = await record();
    if (recorded.isFailure) return recorded;

    if (payment.card) await repository.rememberAccount(payment.card, purchase.accountId);
    if (payment.merchant && purchase.categoryId) await repository.rememberCategory(payment.merchant, purchase.categoryId);
    await repository.remove(payment.id);
    return recorded;
  };

  return { execute: execute };
};
