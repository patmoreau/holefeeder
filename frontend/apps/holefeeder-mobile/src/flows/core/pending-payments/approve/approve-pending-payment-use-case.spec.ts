import { Result } from '@holefeeder/shared/core';
import { anId } from '@holefeeder/shared/testkit';
import { aPendingPayment } from '@/flows/core/pending-payments/__tests__/pending-payment-for-test';
import { PendingPaymentsRepositoryInMemory } from '@/flows/core/pending-payments/__tests__/pending-payments-repository-in-memory';
import { ApprovePendingPaymentUseCase } from '@/flows/core/pending-payments/approve/approve-pending-payment-use-case';

describe('ApprovePendingPaymentUseCase', () => {
  const payment = aPendingPayment({ merchant: 'Epi Corner 12', card: 'Sample Bank Visa Infinite' });
  const accountId = anId();
  const categoryId = anId();
  let repository: PendingPaymentsRepositoryInMemory;

  beforeEach(() => {
    repository = PendingPaymentsRepositoryInMemory();
    repository.add(payment);
  });

  it('records the purchase once and stops the payment from being pending', async () => {
    const transactionId = anId();
    const record = jest.fn().mockResolvedValue(Result.success(transactionId));

    const result = await ApprovePendingPaymentUseCase(repository).execute(payment, { accountId, categoryId }, record);

    expect(result).toBeSuccessWithValue(transactionId);
    expect(record).toHaveBeenCalledTimes(1);
    expect(repository.payments()).toEqual([]);
  });

  it('keeps the payment pending and learns nothing when the purchase is not recorded', async () => {
    const record = async () => Result.failure(['database-locked']);

    const result = await ApprovePendingPaymentUseCase(repository).execute(payment, { accountId, categoryId }, record);

    expect(result).toBeFailureWithErrors(['database-locked']);
    expect(repository.payments()).toEqual([payment]);
    expect(repository.accounts()).toEqual({});
    expect(repository.categories()).toEqual({});
  });

  it('remembers the account of the card and the category of the merchant', async () => {
    const record = async () => Result.success(anId());

    await ApprovePendingPaymentUseCase(repository).execute(payment, { accountId, categoryId }, record);

    expect(repository.accounts()).toEqual({ 'Sample Bank Visa Infinite': accountId });
    expect(repository.categories()).toEqual({ 'Epi Corner 12': categoryId });
  });

  it('remembers nothing for a card and a merchant without a name', async () => {
    const unnamed = aPendingPayment({ merchant: '', card: '' });
    const record = async () => Result.success(anId());

    await ApprovePendingPaymentUseCase(repository).execute(unnamed, { accountId, categoryId }, record);

    expect(repository.accounts()).toEqual({});
    expect(repository.categories()).toEqual({});
  });

  it('keeps the category of the merchant when approved without one', async () => {
    const record = async () => Result.success();
    await repository.rememberCategory(payment.merchant, categoryId);

    await ApprovePendingPaymentUseCase(repository).execute(payment, { accountId }, record);

    expect(repository.categories()).toEqual({ 'Epi Corner 12': categoryId });
    expect(repository.payments()).toEqual([]);
  });

  it('reports a recorded purchase as saved even when the payment could not be cleared', async () => {
    const transactionId = anId();
    repository.isFailing(['storage-full']);

    const result = await ApprovePendingPaymentUseCase(repository).execute(payment, { accountId, categoryId }, async () =>
      Result.success(transactionId)
    );

    expect(result).toBeSuccessWithValue(transactionId);
  });
});
