import { type AsyncResult, Id, Result } from '@holefeeder/shared/core';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';
import { PendingPaymentsRepository } from '@/flows/core/pending-payments/pending-payments-repository';

export type PendingPaymentsRepositoryInMemory = PendingPaymentsRepository & {
  add: (...items: PendingPayment[]) => void;
  isLoading: () => void;
  isFailing: (errors: string[]) => void;
  payments: () => PendingPayment[];
  accounts: () => Record<string, Id>;
  categories: () => Record<string, Id>;
};

export const PendingPaymentsRepositoryInMemory = (): PendingPaymentsRepositoryInMemory => {
  type Listener = (result: AsyncResult<PendingPayment[]>) => void;

  const listeners = new Set<Listener>();
  const accountsInMemory: Record<string, Id> = {};
  const categoriesInMemory: Record<string, Id> = {};
  let paymentsInMemory: PendingPayment[] = [];
  let loadingInMemory = false;
  let errorsInMemory: string[] = [];

  const currentResult = (): AsyncResult<PendingPayment[]> => {
    if (loadingInMemory) return Result.loading();
    if (errorsInMemory.length > 0) return Result.failure(errorsInMemory);
    return Result.success(paymentsInMemory);
  };

  const notifyAll = () => listeners.forEach((listener) => listener(currentResult()));

  const write = async (change: () => void): Promise<Result<void>> => {
    if (errorsInMemory.length > 0) return Result.failure(errorsInMemory);
    change();
    notifyAll();
    return Result.success();
  };

  const watch = (onDataChange: Listener) => {
    listeners.add(onDataChange);
    onDataChange(currentResult());
    return () => {
      listeners.delete(onDataChange);
    };
  };

  const add = (...items: PendingPayment[]) => {
    paymentsInMemory = [...paymentsInMemory, ...items];
    notifyAll();
  };

  const isLoading = () => {
    loadingInMemory = true;
    notifyAll();
  };

  const isFailing = (errors: string[]) => {
    errorsInMemory = errors;
    notifyAll();
  };

  return {
    watch: watch,
    save: (payment) =>
      write(() => {
        paymentsInMemory = [...paymentsInMemory.filter(({ id }) => id !== payment.id), payment];
      }),
    remove: (id) =>
      write(() => {
        paymentsInMemory = paymentsInMemory.filter((payment) => payment.id !== id);
      }),
    recall: ({ card, merchant }) => ({ accountId: accountsInMemory[card], categoryId: categoriesInMemory[merchant] }),
    rememberAccount: (card, accountId) =>
      write(() => {
        accountsInMemory[card] = accountId;
      }),
    rememberCategory: (merchant, categoryId) =>
      write(() => {
        categoriesInMemory[merchant] = categoryId;
      }),
    add: add,
    isLoading: isLoading,
    isFailing: isFailing,
    payments: () => paymentsInMemory,
    accounts: () => accountsInMemory,
    categories: () => categoriesInMemory,
  };
};
