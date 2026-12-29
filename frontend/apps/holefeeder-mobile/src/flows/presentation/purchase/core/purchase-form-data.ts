import { DateIntervalType, DateOnly } from '@holefeeder/shared/core';
import { Account } from '@/accounts/core/account';
import { Category } from '@/flows/core/categories/category';
import { Tag } from '@/flows/core/flows/tag';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';

export const PurchaseType = {
  expense: 'expense',
  gain: 'gain',
  transfer: 'transfer',
} as const;

export type PurchaseType = (typeof PurchaseType)[keyof typeof PurchaseType];

export type PurchaseFormData = {
  purchaseType: PurchaseType;
  date: DateOnly;
  amount: number;
  description: string;
  sourceAccount: Account;
  targetAccount: Account;
  category: Category;
  tags: Tag[];
  hasCashflow: boolean;
  cashflowEffectiveDate: DateOnly;
  cashflowIntervalType: DateIntervalType;
  cashflowFrequency: number;
  pendingPayment?: PendingPayment;
};
