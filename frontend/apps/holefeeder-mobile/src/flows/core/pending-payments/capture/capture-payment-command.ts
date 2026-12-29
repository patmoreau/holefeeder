import { DateOnly, DateOnlyErrors, Id, Money, Result, withDate } from '@holefeeder/shared/core';
import { isValid } from 'date-fns';
import { CapturedAmount } from '@/flows/core/pending-payments/captured-amount';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';

export type CapturePaymentCommand = PendingPayment;

const readText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

const readAmount = (value: unknown): Money | undefined => {
  const amount = CapturedAmount.parse(readText(value));
  return amount.isSuccess ? amount.value : undefined;
};

const readDate = (value: unknown): Result<DateOnly> => {
  const capturedAt = new Date(typeof value === 'number' ? value : Number.NaN);
  return isValid(capturedAt) ? Result.success(withDate(capturedAt).toDateOnly()) : Result.failure([DateOnlyErrors.invalid]);
};

const create = (capture: Record<string, unknown>): Result<CapturePaymentCommand> =>
  Result.combine<CapturePaymentCommand>({
    id: Id.create(capture.id),
    date: readDate(capture.capturedAt),
    amount: Result.success(readAmount(capture.amount)),
    merchant: Result.success(readText(capture.merchant)),
    card: Result.success(readText(capture.card)),
  });

export const CapturePaymentCommand = { create: create };
