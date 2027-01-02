import { AmountTone } from '@holefeeder/shared/core';
import { useTranslation } from 'react-i18next';
import { Account } from '@/accounts/core/account';
import { Category } from '@/flows/core/categories/category';
import { Tag } from '@/flows/core/flows/tag';
import { BasicSection } from '@/flows/presentation/purchase/BasicSection';
import { CashflowSection } from '@/flows/presentation/purchase/CashflowSection';
import { type ExpenseNote } from '@/flows/presentation/purchase/core/expense-note';
import { PurchaseType } from '@/flows/presentation/purchase/core/purchase-form-data';
import { usePurchaseForm } from '@/flows/presentation/purchase/core/use-purchase-form';
import { PurchaseTransferSection } from '@/flows/presentation/purchase/PurchaseTransferSection';
import { TransferSection } from '@/flows/presentation/purchase/TransferSection';
import { tk } from '@/i18n/translations';
import { AmountHeroForm } from '@/shared/presentation/components/fields/AmountHeroForm';

type PurchaseFormProps = {
  accounts: Account[];
  categories: Category[];
  tags: Tag[];
  ExpenseNote?: ExpenseNote;
};

export const PurchaseFormContent = ({ accounts, categories, tags, ExpenseNote }: PurchaseFormProps) => {
  const { t } = useTranslation();
  const { formData, updateFormField } = usePurchaseForm();

  return (
    <AmountHeroForm
      header={
        <PurchaseTransferSection
          selectedPurchaseType={formData.purchaseType}
          onSelectPurchaseType={(type) => updateFormField('purchaseType', type)}
        />
      }
      caption={t(tk.purchase.basicSection.amount)}
      autoFocus={formData.pendingPayment?.amount === undefined}
      amount={formData.amount}
      onAmountChange={(amount) => updateFormField('amount', amount)}
      tone={AmountTone.ofCategoryType(formData.purchaseType)}
    >
      {formData.purchaseType !== PurchaseType.transfer && (
        <>
          <BasicSection accounts={accounts} categories={categories} tags={tags} ExpenseNote={ExpenseNote} />
          <CashflowSection />
        </>
      )}
      {formData.purchaseType === PurchaseType.transfer && <TransferSection accounts={accounts} />}
    </AmountHeroForm>
  );
};
