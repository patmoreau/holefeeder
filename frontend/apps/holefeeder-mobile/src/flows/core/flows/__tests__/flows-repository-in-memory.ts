import { type AsyncResult, Id, Result } from '@holefeeder/shared/core';
import { anId } from '@holefeeder/shared/testkit';
import { AccountVariation } from '@/flows/core/flows/account-variation';
import { Cashflow } from '@/flows/core/flows/cashflow';
import { CashflowVariation } from '@/flows/core/flows/cashflow-variation';
import { CreateFlowCommand } from '@/flows/core/flows/create/create-flow-command';
import { FlowsRepository } from '@/flows/core/flows/flows-repository';
import { ModifyFlowCommand } from '@/flows/core/flows/modify/modify-flow-command';
import { ModifyCashflowCommand } from '@/flows/core/flows/modify-cashflow/modify-cashflow-command';
import { PayFlowCommand } from '@/flows/core/flows/pay/pay-flow-command';
import { Tag } from '@/flows/core/flows/tag';
import { Transaction } from '@/flows/core/flows/transaction';
import { TransferFlowCommand } from '@/flows/core/flows/transfer/transfer-flow-command';

export type FlowsRepositoryInMemory = FlowsRepository & {
  addAccountVariations: (...items: AccountVariation[]) => void;
  addCashflowVariations: (...items: CashflowVariation[]) => void;
  addCashflows: (...items: Cashflow[]) => void;
  addTags: (...items: Tag[]) => void;
  addTransactions: (...items: Transaction[]) => void;
  isLoading: () => void;
  isFailing: (errors: string[]) => void;
  createdFlows: () => CreateFlowCommand[];
  paidCommands: () => PayFlowCommand[];
  modifiedCashflows: () => ModifyCashflowCommand[];
  deactivatedCashflowIds: () => Id[];
  deletedTransactionIds: () => Id[];
};

export const FlowsRepositoryInMemory = (): FlowsRepositoryInMemory => {
  const accountVariationsInMemory: AccountVariation[] = [];
  const cashflowVariationsInMemory: CashflowVariation[] = [];
  const cashflowsInMemory: Cashflow[] = [];
  const tagsInMemory: Tag[] = [];
  const transactionsInMemory: Transaction[] = [];
  const createdFlowsInMemory: CreateFlowCommand[] = [];
  const paidCommandsInMemory: PayFlowCommand[] = [];
  const modifiedCashflowsInMemory: ModifyCashflowCommand[] = [];
  const deactivatedCashflowIdsInMemory: Id[] = [];
  const deletedTransactionIdsInMemory: Id[] = [];
  let loadingInMemory = false;
  let errorsInMemory: string[] = [];

  type Listener<T> = (result: AsyncResult<T>) => void;
  type AccountVariationListener = { accountId: Id; listener: Listener<AccountVariation | undefined> };
  type TransactionListener = { transactionId: Id; listener: Listener<Transaction> };
  type TransactionsListener = { listener: Listener<Transaction[]>; accountId?: Id; limit?: number; offset?: number };
  type LatestTransactionsListener = { listener: Listener<Transaction[]>; limit?: number };
  type TransactionCountListener = { listener: Listener<number>; accountId?: Id };

  const accountVariationListeners: AccountVariationListener[] = [];
  const cashflowVariationsListeners: Listener<CashflowVariation[]>[] = [];
  const cashflowsListeners: Listener<Cashflow[]>[] = [];
  const tagsListeners: Listener<Tag[]>[] = [];
  const latestTransactionsListeners: LatestTransactionsListener[] = [];
  const transactionListeners: TransactionListener[] = [];
  const transactionsListeners: TransactionsListener[] = [];
  const transactionCountListeners: TransactionCountListener[] = [];

  const emit = <T>(listeners: Listener<T>[], result: AsyncResult<T>) => listeners.forEach((l) => l(result));

  const currentResult = <T>(value: T): AsyncResult<T> => {
    if (loadingInMemory) return Result.loading();
    if (errorsInMemory.length > 0) return Result.failure(errorsInMemory);
    return Result.success(value);
  };

  const notifyAll = () => {
    accountVariationListeners.forEach(({ accountId, listener }) => {
      const found = accountVariationsInMemory.find((v) => v.accountId === accountId);
      listener(currentResult(found));
    });
    emit(cashflowVariationsListeners, currentResult(cashflowVariationsInMemory));
    emit(cashflowsListeners, currentResult(cashflowsInMemory));
    emit(tagsListeners, currentResult(tagsInMemory));
    latestTransactionsListeners.forEach(({ listener, limit }) => listener(currentResult(transactionsInMemory.slice(0, limit))));
    transactionsListeners.forEach(({ listener, accountId, limit, offset }) => {
      const filtered = transactionsInMemory
        .filter((t) => (accountId ? t.accountId === accountId : true))
        .slice(offset ?? 0, limit !== undefined ? (offset ?? 0) + limit : undefined);
      listener(currentResult(filtered));
    });
    transactionCountListeners.forEach(({ listener, accountId }) => {
      const length = transactionsInMemory.filter((t) => (accountId ? t.accountId === accountId : true)).length;
      listener(currentResult(length));
    });
  };

  const subscribe = <T>(listeners: Listener<T>[], listener: Listener<T>, initialResult: AsyncResult<T>) => {
    listeners.push(listener);
    listener(initialResult);
    return () => listeners.splice(listeners.indexOf(listener), 1);
  };

  const create = (purchase: CreateFlowCommand): Promise<Result<Id>> => {
    if (errorsInMemory.length > 0) return Promise.resolve(Result.failure(errorsInMemory));
    createdFlowsInMemory.push(purchase);
    return Promise.resolve(Result.success(anId()));
  };

  const modify = (_purchase: ModifyFlowCommand): Promise<Result<Id>> => {
    return Promise.resolve(Result.success(anId()));
  };

  const modifyCashflow = (command: ModifyCashflowCommand): Promise<Result<Id>> => {
    modifiedCashflowsInMemory.push(command);
    if (errorsInMemory.length > 0) return Promise.resolve(Result.failure(errorsInMemory));
    return Promise.resolve(Result.success(command.id));
  };

  const pay = (command: PayFlowCommand): Promise<Result<Id>> => {
    paidCommandsInMemory.push(command);
    if (errorsInMemory.length > 0) return Promise.resolve(Result.failure(errorsInMemory));
    return Promise.resolve(Result.success(anId()));
  };

  const deactivateUpcoming = (cashflowId: Id): Promise<Result<void>> => {
    deactivatedCashflowIdsInMemory.push(cashflowId);
    if (errorsInMemory.length > 0) return Promise.resolve(Result.failure(errorsInMemory));
    return Promise.resolve(Result.success());
  };

  const deleteTransaction = (transactionId: Id): Promise<Result<void>> => {
    deletedTransactionIdsInMemory.push(transactionId);
    if (errorsInMemory.length > 0) return Promise.resolve(Result.failure(errorsInMemory));
    const index = transactionsInMemory.findIndex((t) => t.id === transactionId);
    if (index >= 0) transactionsInMemory.splice(index, 1);
    notifyAll();
    return Promise.resolve(Result.success());
  };

  const paidCommands = () => paidCommandsInMemory;

  const modifiedCashflows = () => modifiedCashflowsInMemory;

  const deactivatedCashflowIds = () => deactivatedCashflowIdsInMemory;

  const deletedTransactionIds = () => deletedTransactionIdsInMemory;

  const transfer = (_command: TransferFlowCommand): Promise<Result<void>> => {
    return Promise.resolve(Result.success());
  };

  const watchAccountVariation = (accountId: Id, onDataChange: Listener<AccountVariation | undefined>) => {
    const entry: AccountVariationListener = { accountId, listener: onDataChange };
    accountVariationListeners.push(entry);
    const found = accountVariationsInMemory.find((v) => v.accountId === accountId);
    onDataChange(currentResult(found));
    return () => accountVariationListeners.splice(accountVariationListeners.indexOf(entry), 1);
  };

  const watchCashflowVariations = (onDataChange: Listener<CashflowVariation[]>) =>
    subscribe(cashflowVariationsListeners, onDataChange, currentResult(cashflowVariationsInMemory));

  const watchCashflows = (onDataChange: Listener<Cashflow[]>) => subscribe(cashflowsListeners, onDataChange, currentResult(cashflowsInMemory));

  const watchTags = (onDataChange: Listener<Tag[]>) => subscribe(tagsListeners, onDataChange, currentResult(tagsInMemory));

  const watchTransaction = (transactionId: Id, onDataChange: Listener<Transaction>) => {
    const entry: TransactionListener = { transactionId, listener: onDataChange };
    transactionListeners.push(entry);
    const filtered = transactionsInMemory.filter((t) => t.id === transactionId).slice(0, 1)[0];
    onDataChange(currentResult(filtered));
    return () => transactionListeners.splice(transactionListeners.indexOf(entry), 1);
  };

  const watchTransactions = (onDataChange: Listener<Transaction[]>, accountId?: Id, limit?: number, offset?: number) => {
    const entry: TransactionsListener = { listener: onDataChange, accountId, limit, offset };
    transactionsListeners.push(entry);
    const filtered = transactionsInMemory
      .filter((t) => (accountId ? t.accountId === accountId : true))
      .slice(offset ?? 0, limit !== undefined ? (offset ?? 0) + limit : undefined);
    onDataChange(currentResult(filtered));
    return () => transactionsListeners.splice(transactionsListeners.indexOf(entry), 1);
  };

  const watchTransactionCount = (onDataChange: Listener<number>, accountId?: Id) => {
    const entry: TransactionCountListener = { listener: onDataChange, accountId };
    transactionCountListeners.push(entry);
    const length = transactionsInMemory.filter((t) => (accountId ? t.accountId === accountId : true)).length;
    onDataChange(currentResult(length));
    return () => transactionCountListeners.splice(transactionCountListeners.indexOf(entry), 1);
  };

  const addAccountVariations = (...items: AccountVariation[]) => {
    accountVariationsInMemory.push(...items);
    accountVariationListeners.forEach(({ accountId, listener }) => {
      const found = accountVariationsInMemory.find((v) => v.accountId === accountId);
      listener(currentResult(found));
    });
  };

  const addCashflowVariations = (...items: CashflowVariation[]) => {
    cashflowVariationsInMemory.push(...items);
    emit(cashflowVariationsListeners, currentResult(cashflowVariationsInMemory));
  };

  const addCashflows = (...items: Cashflow[]) => {
    cashflowsInMemory.push(...items);
    emit(cashflowsListeners, currentResult(cashflowsInMemory));
  };

  const addTags = (...items: Tag[]) => {
    tagsInMemory.push(...items);
    emit(tagsListeners, currentResult(tagsInMemory));
  };

  const addTransactions = (...items: Transaction[]) => {
    transactionsInMemory.push(...items);
    latestTransactionsListeners.forEach(({ listener, limit }) => listener(currentResult(transactionsInMemory.slice(0, limit))));
    transactionsListeners.forEach(({ listener, accountId, limit, offset }) => {
      const filtered = transactionsInMemory
        .filter((t) => (accountId ? t.accountId === accountId : true))
        .slice(offset ?? 0, limit !== undefined ? (offset ?? 0) + limit : undefined);
      listener(currentResult(filtered));
    });
    transactionCountListeners.forEach(({ listener, accountId }) => {
      const length = transactionsInMemory.filter((t) => (accountId ? t.accountId === accountId : true)).length;
      listener(currentResult(length));
    });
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
    create: create,
    modify: modify,
    modifyCashflow: modifyCashflow,
    pay: pay,
    deactivateUpcoming: deactivateUpcoming,
    deleteTransaction: deleteTransaction,
    transfer: transfer,
    watchAccountVariation: watchAccountVariation,
    watchCashflowVariations: watchCashflowVariations,
    watchCashflows: watchCashflows,
    watchTags: watchTags,
    watchTransaction: watchTransaction,
    watchTransactions: watchTransactions,
    watchTransactionCount: watchTransactionCount,
    addAccountVariations: addAccountVariations,
    addCashflowVariations: addCashflowVariations,
    addCashflows: addCashflows,
    addTags: addTags,
    addTransactions: addTransactions,
    isLoading: isLoading,
    isFailing: isFailing,
    createdFlows: () => createdFlowsInMemory,
    paidCommands: paidCommands,
    modifiedCashflows: modifiedCashflows,
    deactivatedCashflowIds: deactivatedCashflowIds,
    deletedTransactionIds: deletedTransactionIds,
  };
};
