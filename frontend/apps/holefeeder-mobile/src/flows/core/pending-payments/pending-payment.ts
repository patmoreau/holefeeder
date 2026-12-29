import { DateOnly, Id, Money } from '@holefeeder/shared/core';

export type PendingPayment = {
  id: Id;
  date: DateOnly;
  amount?: Money;
  merchant: string;
  card: string;
};
