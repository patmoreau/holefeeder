import { type AsyncResult, Id, Result } from '@holefeeder/shared/core';
import { PendingPayment } from './pending-payment';

export type RememberedPurchase = {
  accountId?: Id;
  categoryId?: Id;
};

export type PendingPaymentsRepository = {
  watch: (onDataChange: (result: AsyncResult<PendingPayment[]>) => void) => () => void;
  save: (payment: PendingPayment) => Promise<Result<void>>;
  remove: (id: Id) => Promise<Result<void>>;
  recall: (payment: PendingPayment) => RememberedPurchase;
  rememberAccount: (card: string, accountId: Id) => Promise<Result<void>>;
  rememberCategory: (merchant: string, categoryId: Id) => Promise<Result<void>>;
};
