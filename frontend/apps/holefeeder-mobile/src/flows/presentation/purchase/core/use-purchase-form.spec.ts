import { CategoryTypes, Money } from '@holefeeder/shared/core';
import { anAccount, toAccount } from '@/accounts/core/__tests__/account-for-test';
import { aCategory, toCategory } from '@/flows/core/categories/__tests__/category-for-test';
import { FlowsRepositoryInMemory } from '@/flows/core/flows/__tests__/flows-repository-in-memory';
import { aPendingPayment } from '@/flows/core/pending-payments/__tests__/pending-payment-for-test';
import { PendingPaymentsRepositoryInMemory } from '@/flows/core/pending-payments/__tests__/pending-payments-repository-in-memory';
import { PurchaseFormData, PurchaseType } from '@/flows/presentation/purchase/core/purchase-form-data';
import { PurchaseFormDefaults } from '@/flows/presentation/purchase/core/purchase-form-defaults';
import { PurchaseFormError, savePurchase, validatePurchaseForm } from '@/flows/presentation/purchase/core/use-purchase-form';
import { aRepositoriesState } from '@/shared/repositories/__tests__/repositories-state-for-test';

describe('purchase form of a pending payment', () => {
  const payment = aPendingPayment({ amount: Money.valid(54.16), merchant: 'Epi Corner 12', card: 'Sample Bank Visa Infinite' });
  const accounts = anAccount().times(2).map(toAccount);
  const category = toCategory(aCategory({ type: CategoryTypes.expense }));
  let flowRepository: FlowsRepositoryInMemory;
  let pendingPaymentRepository: PendingPaymentsRepositoryInMemory;

  const formData = (overrides?: Partial<PurchaseFormData>): PurchaseFormData => {
    const defaults = PurchaseFormDefaults.create({ accounts: accounts, categories: [category], pendingPayment: payment });
    if (defaults.isFailure) throw new Error(`Expected form data, got ${defaults.errors}`);
    return { ...defaults.value, ...overrides };
  };

  const save = (overrides?: Partial<PurchaseFormData>) =>
    savePurchase(aRepositoriesState({ flowRepository, pendingPaymentRepository }), formData(overrides));

  beforeEach(() => {
    flowRepository = FlowsRepositoryInMemory();
    pendingPaymentRepository = PendingPaymentsRepositoryInMemory();
    pendingPaymentRepository.add(payment);
  });

  it('approves the payment when the purchase is saved', async () => {
    const result = await save();

    expect(result.isSuccess).toBe(true);
    expect(flowRepository.createdFlows()).toEqual([
      expect.objectContaining({ date: payment.date, amount: 54.16, description: 'Epi Corner 12', accountId: accounts[0].id }),
    ]);
    expect(pendingPaymentRepository.payments()).toEqual([]);
    expect(pendingPaymentRepository.accounts()).toEqual({ 'Sample Bank Visa Infinite': accounts[0].id });
    expect(pendingPaymentRepository.categories()).toEqual({ 'Epi Corner 12': category.id });
  });

  it.each([PurchaseType.gain, PurchaseType.transfer])('remembers no category when saved as a %s', async (purchaseType) => {
    await save({ purchaseType: purchaseType });

    expect(pendingPaymentRepository.payments()).toEqual([]);
    expect(pendingPaymentRepository.categories()).toEqual({});
  });

  it('requires an amount when the captured one is missing', () => {
    expect(validatePurchaseForm(formData({ amount: 0 }))).toEqual({ amount: PurchaseFormError.amountRequired });
    expect(validatePurchaseForm(formData())).toEqual({});
  });

  it('keeps the payment pending when the purchase cannot be saved', async () => {
    flowRepository.isFailing(['database-locked']);

    expect(await save()).toBeFailureWithErrors(['database-locked']);
    expect(pendingPaymentRepository.payments()).toEqual([payment]);
  });

  it('leaves pending payments alone when saving an ordinary purchase', async () => {
    await save({ pendingPayment: undefined });

    expect(flowRepository.createdFlows()).toHaveLength(1);
    expect(pendingPaymentRepository.payments()).toEqual([payment]);
  });
});
