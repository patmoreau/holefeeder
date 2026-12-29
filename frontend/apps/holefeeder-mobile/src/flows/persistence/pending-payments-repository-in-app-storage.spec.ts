import { type AsyncResult, Id, Money, Result } from '@holefeeder/shared/core';
import { anId } from '@holefeeder/shared/testkit';
import { aPendingPayment } from '@/flows/core/pending-payments/__tests__/pending-payment-for-test';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';
import {
  PendingPaymentsRepositoryInAppStorage,
  PendingPaymentsStorageErrors,
} from '@/flows/persistence/pending-payments-repository-in-app-storage';
import { AppStorageInMemory } from '@/shared/__tests__/app-storage-in-memory';
import { AppStorage } from '@/shared/persistence/app-storage';

const read = (storage: AppStorage, userId = 'user-1'): AsyncResult<PendingPayment[]> => {
  const onDataChange = jest.fn();
  PendingPaymentsRepositoryInAppStorage(storage, userId).watch(onDataChange)();
  return onDataChange.mock.calls[0][0];
};

describe('PendingPaymentsRepositoryInAppStorage', () => {
  let storage: AppStorage;

  beforeEach(() => {
    storage = AppStorageInMemory();
  });

  it('has no pending payments at first', () => {
    expect(read(storage)).toBeSuccessWithValue([]);
  });

  it('still has the saved payments after a restart, in the order they were saved', async () => {
    const [first, second] = [aPendingPayment({ amount: Money.valid(48.37) }), aPendingPayment({ amount: undefined })];
    const repository = PendingPaymentsRepositoryInAppStorage(storage, 'user-1');

    expect(await repository.save(first)).toBeSuccessWithValue(undefined);
    await repository.save(second);

    expect(read(storage)).toBeSuccessWithValue([first, second]);
  });

  it('replaces a payment saved again', async () => {
    const payment = aPendingPayment();
    const repository = PendingPaymentsRepositoryInAppStorage(storage, 'user-1');

    await repository.save(payment);
    await repository.save(payment);

    expect(read(storage)).toBeSuccessWithValue([payment]);
  });

  it('removes a payment', async () => {
    const [removed, kept] = [aPendingPayment(), aPendingPayment()];
    const repository = PendingPaymentsRepositoryInAppStorage(storage, 'user-1');
    await repository.save(removed);
    await repository.save(kept);

    expect(await repository.remove(removed.id)).toBeSuccessWithValue(undefined);

    expect(read(storage)).toBeSuccessWithValue([kept]);
  });

  it('tells watchers about changes until they unsubscribe', async () => {
    const payment = aPendingPayment();
    const onDataChange = jest.fn();
    const repository = PendingPaymentsRepositoryInAppStorage(storage, 'user-1');

    const unsubscribe = repository.watch(onDataChange);
    await repository.save(payment);
    unsubscribe();
    await repository.remove(payment.id);

    expect(onDataChange.mock.calls).toEqual([[Result.success([])], [Result.success([payment])]]);
  });

  it('hides the payments and the remembered choices of another user', async () => {
    const payment = aPendingPayment();
    const repository = PendingPaymentsRepositoryInAppStorage(storage, 'user-1');
    await repository.save(payment);
    await repository.rememberAccount(payment.card, anId());

    expect(read(storage, 'user-2')).toBeSuccessWithValue([]);
    expect(PendingPaymentsRepositoryInAppStorage(storage, 'user-2').recall(payment)).toEqual({});
  });

  it('recalls the last account of the card and the last category of the merchant', async () => {
    const payment = aPendingPayment();
    const [accountId, categoryId]: Id[] = [anId(), anId()];
    const repository = PendingPaymentsRepositoryInAppStorage(storage, 'user-1');
    await repository.rememberAccount(payment.card, anId());
    await repository.rememberAccount(payment.card, accountId);
    await repository.rememberCategory(payment.merchant, categoryId);

    const restarted = PendingPaymentsRepositoryInAppStorage(storage, 'user-1');

    expect(restarted.recall(payment)).toEqual({ accountId: accountId, categoryId: categoryId });
    expect(restarted.recall(aPendingPayment({ card: 'Other', merchant: 'Other' }))).toEqual({});
  });

  it.each(['not json', '{}', '[null]', '[{"id":"1"}]'])('reports stored payments it cannot read: %p', async (stored) => {
    storage.setString('pending_payments_user-1', stored);
    const repository = PendingPaymentsRepositoryInAppStorage(storage, 'user-1');

    expect(read(storage)).toBeFailureWithErrors([PendingPaymentsStorageErrors.unreadable]);
    expect(await repository.save(aPendingPayment())).toBeFailureWithErrors([PendingPaymentsStorageErrors.unreadable]);
    expect(storage.getString('pending_payments_user-1')).toBe(stored);
  });

  it('remembers nothing when the remembered choices cannot be read', () => {
    const payment = aPendingPayment();
    storage.setString('pending_payment_accounts_user-1', 'not json');
    storage.setString('pending_payment_categories_user-1', JSON.stringify({ [payment.merchant]: 'groceries' }));

    expect(PendingPaymentsRepositoryInAppStorage(storage, 'user-1').recall(payment)).toEqual({});
  });

  it('reports a payment it could not write', async () => {
    const full: AppStorage = {
      ...storage,
      setString: () => {
        throw new Error('disk full');
      },
    };

    const result = await PendingPaymentsRepositoryInAppStorage(full, 'user-1').save(aPendingPayment());

    expect(result).toBeFailureWithErrors([PendingPaymentsStorageErrors.notSaved]);
  });
});
