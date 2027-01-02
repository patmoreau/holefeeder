import { today } from '@holefeeder/shared/core';
import { useApiQuery } from '@/shared/api/use-api-query';
import { PurchasePreview } from '../domain/category-budget';

export type PurchaseDetails = { categoryId: string; date: string; amount: string };

export const usePurchasePreview = (purchase: PurchaseDetails) =>
  useApiQuery(
    `/api/v2/category-budgets/purchase-preview?${new URLSearchParams({ ...purchase, asOfDate: today() }).toString()}`,
    PurchasePreview.valid
  );
