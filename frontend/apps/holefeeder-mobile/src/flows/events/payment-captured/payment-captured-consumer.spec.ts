import { anId } from '@holefeeder/shared/testkit';
import { AppIntentInvocation } from 'expo-app-intents';
import { PendingPaymentsRepositoryInMemory } from '@/flows/core/pending-payments/__tests__/pending-payments-repository-in-memory';
import { PaymentCapturedConsumer } from '@/flows/events/payment-captured/payment-captured-consumer';

const aLogPayment = (overrides?: Partial<AppIntentInvocation>): AppIntentInvocation => ({
  id: anId().toUpperCase(),
  name: 'logPayment',
  params: { amount: '19,95\u00a0$', merchant: 'Abc12345exampleville Fst', card: 'Sample Bank Visa Infinite' },
  createdAt: new Date(2026, 11, 28, 15, 44, 2).getTime() + 0.3,
  ...overrides,
});

describe('PaymentCapturedConsumer', () => {
  let repository: PendingPaymentsRepositoryInMemory;
  let remove: jest.Mock;

  const consume = (...invocations: AppIntentInvocation[]) => PaymentCapturedConsumer(repository, remove).consume(invocations);

  beforeEach(() => {
    repository = PendingPaymentsRepositoryInMemory();
    remove = jest.fn().mockResolvedValue(undefined);
  });

  it('keeps every captured payment as pending and takes it off the queue', async () => {
    const [first, second] = [aLogPayment(), aLogPayment()];

    await consume(first, second);

    expect(repository.payments()).toEqual([
      { id: first.id, date: '2026-12-28', amount: 19.95, merchant: 'Abc12345exampleville Fst', card: 'Sample Bank Visa Infinite' },
      expect.objectContaining({ id: second.id }),
    ]);
    expect(remove.mock.calls).toEqual([[first.id], [second.id]]);
  });

  it('leaves a payment that could not be kept in the queue', async () => {
    repository.isFailing(['storage-full']);

    await consume(aLogPayment());

    expect(remove).not.toHaveBeenCalled();
  });

  it('ignores other intents', async () => {
    await consume(aLogPayment({ name: 'openInsights' }));

    expect(repository.payments()).toEqual([]);
    expect(remove).not.toHaveBeenCalled();
  });
});
