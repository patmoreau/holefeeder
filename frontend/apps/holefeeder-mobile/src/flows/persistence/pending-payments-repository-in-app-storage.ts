import { type AsyncResult, DateOnly, Id, Money, Result } from '@holefeeder/shared/core';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';
import { PendingPaymentsRepository } from '@/flows/core/pending-payments/pending-payments-repository';
import { AppStorage } from '@/shared/persistence/app-storage';

export const PendingPaymentsStorageErrors = {
  unreadable: 'pending-payments-unreadable',
  notSaved: 'pending-payments-not-saved',
};

type PendingPaymentRow = {
  id: string;
  date: string;
  amountCents?: number;
  merchant: string;
  card: string;
};

const toRow = ({ amount, ...payment }: PendingPayment): PendingPaymentRow => ({
  ...payment,
  amountCents: amount === undefined ? undefined : Money.toCents(amount),
});

const toPendingPayment = (row: PendingPaymentRow): Result<PendingPayment> =>
  Result.combine<PendingPayment>({
    id: Id.create(row.id),
    date: DateOnly.create(row.date),
    amount: row.amountCents === undefined ? Result.success(undefined) : Money.create(row.amountCents / 100),
    merchant: Result.success(row.merchant),
    card: Result.success(row.card),
  });

export const PendingPaymentsRepositoryInAppStorage = (storage: AppStorage, userId: string): PendingPaymentsRepository => {
  type Listener = (result: AsyncResult<PendingPayment[]>) => void;

  const paymentsKey = `pending_payments_${userId}`;
  const accountsKey = `pending_payment_accounts_${userId}`;
  const categoriesKey = `pending_payment_categories_${userId}`;
  const listeners = new Set<Listener>();

  const readPayments = (): Result<PendingPayment[]> => {
    try {
      const rows: PendingPaymentRow[] = JSON.parse(storage.getString(paymentsKey) ?? '[]');
      const payments = Result.combineArray(rows.map(toPendingPayment));
      return payments.isSuccess ? payments : Result.failure([PendingPaymentsStorageErrors.unreadable]);
    } catch {
      return Result.failure([PendingPaymentsStorageErrors.unreadable]);
    }
  };

  const write = (key: string, value: unknown): Result<void> => {
    try {
      storage.setString(key, JSON.stringify(value));
      return Result.success();
    } catch {
      return Result.failure([PendingPaymentsStorageErrors.notSaved]);
    }
  };

  const changePayments = async (change: (payments: PendingPayment[]) => PendingPayment[]): Promise<Result<void>> => {
    const payments = readPayments();
    if (payments.isFailure) return payments;

    const written = write(paymentsKey, change(payments.value).map(toRow));
    if (written.isSuccess) listeners.forEach((listener) => listener(readPayments()));
    return written;
  };

  const readChoices = (key: string): Record<string, unknown> => {
    try {
      return JSON.parse(storage.getString(key) ?? '{}') ?? {};
    } catch {
      return {};
    }
  };

  const recallChoice = (key: string, name: string): Id | undefined => {
    const id = Id.create(readChoices(key)[name]);
    return id.isSuccess ? id.value : undefined;
  };

  const rememberChoice = async (key: string, name: string, id: Id): Promise<Result<void>> => write(key, { ...readChoices(key), [name]: id });

  const watch = (onDataChange: Listener) => {
    listeners.add(onDataChange);
    onDataChange(readPayments());
    return () => {
      listeners.delete(onDataChange);
    };
  };

  return {
    watch: watch,
    save: (payment) => changePayments((payments) => [...payments.filter(({ id }) => id !== payment.id), payment]),
    remove: (id) => changePayments((payments) => payments.filter((payment) => payment.id !== id)),
    recall: ({ card, merchant }) => ({
      accountId: recallChoice(accountsKey, card),
      categoryId: recallChoice(categoriesKey, merchant),
    }),
    rememberAccount: (card, accountId) => rememberChoice(accountsKey, card, accountId),
    rememberCategory: (merchant, categoryId) => rememberChoice(categoriesKey, merchant, categoryId),
  };
};
