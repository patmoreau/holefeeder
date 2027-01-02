export type CashflowVariationRow = {
  id: string;
  accountId: string;
  categoryId: string;
  lastPaidDate: string;
  lastCashflowDate: string;
  amount: number;
  description: string;
  effectiveDate: string;
  frequency: number;
  intervalType: string;
  categoryType: string;
  categoryName: string;
  categoryColor: string;
  tags: string;
};
