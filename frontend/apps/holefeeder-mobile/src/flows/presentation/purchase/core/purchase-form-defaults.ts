import { CategoryTypes, Id, Result, today } from '@holefeeder/shared/core';
import { Account } from '@/accounts/core/account';
import { Category } from '@/flows/core/categories/category';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';
import { PurchaseFormData, PurchaseType } from '@/flows/presentation/purchase/core/purchase-form-data';

export const PurchaseFormDefaultsErrors = {
  missingAccount: 'missing-account',
  missingCategory: 'missing-category',
};

export type PurchaseFormDefaultsParams = {
  accounts: Account[];
  categories: Category[];
  /** The account the purchase was started from, when there is one. */
  accountId?: Id;
  categoryId?: Id;
  pendingPayment?: PendingPayment;
};

const create = ({ accounts, categories, accountId, categoryId, pendingPayment }: PurchaseFormDefaultsParams): Result<PurchaseFormData> => {
  const sourceAccount = accounts.find((account) => account.id === accountId) ?? accounts[0];
  const expenses = categories.filter((category) => category.type === CategoryTypes.expense && !category.system);
  const category = expenses.find((category) => category.id === categoryId) ?? expenses[0];

  if (!sourceAccount || !category) {
    return Result.failure([
      ...(sourceAccount ? [] : [PurchaseFormDefaultsErrors.missingAccount]),
      ...(category ? [] : [PurchaseFormDefaultsErrors.missingCategory]),
    ]);
  }

  // A transfer to itself fails validation, so pick anything else when there is anything else.
  const targetAccount = accounts.find((account) => account.id !== sourceAccount.id) ?? sourceAccount;

  return Result.success({
    purchaseType: PurchaseType.expense,
    date: pendingPayment?.date ?? today(),
    amount: pendingPayment?.amount ?? 0,
    description: pendingPayment?.merchant ?? '',
    sourceAccount: sourceAccount,
    targetAccount: targetAccount,
    category: category,
    tags: [],
    hasCashflow: false,
    cashflowEffectiveDate: today(),
    cashflowIntervalType: 'monthly',
    cashflowFrequency: 1,
    pendingPayment: pendingPayment,
  });
};

export const PurchaseFormDefaults = {
  create: create,
};
