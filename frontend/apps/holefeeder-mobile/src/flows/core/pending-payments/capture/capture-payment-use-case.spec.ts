import { IdErrors } from '@holefeeder/shared/core';
import { anId } from '@holefeeder/shared/testkit';
import { PendingPaymentsRepositoryInMemory } from '@/flows/core/pending-payments/__tests__/pending-payments-repository-in-memory';
import { CapturePaymentUseCase } from '@/flows/core/pending-payments/capture/capture-payment-use-case';

const aCapture = (overrides?: Record<string, unknown>) => ({
  id: anId(),
  amount: '31,48\u00a0$',
  merchant: 'Marche Exemplaire (test)',
  card: 'Sample Bank Visa Infinite',
  capturedAt: new Date(2026, 11, 28, 15, 37).getTime(),
  ...overrides,
});

describe('CapturePaymentUseCase', () => {
  let repository: PendingPaymentsRepositoryInMemory;

  beforeEach(() => {
    repository = PendingPaymentsRepositoryInMemory();
  });

  it('keeps a captured payment as pending', async () => {
    const id = anId();

    const result = await CapturePaymentUseCase(repository).execute(aCapture({ id: id }));

    expect(result).toBeSuccessWithValue(undefined);
    expect(repository.payments()).toEqual([
      { id: id, date: '2026-12-28', amount: 31.48, merchant: 'Marche Exemplaire (test)', card: 'Sample Bank Visa Infinite' },
    ]);
  });

  it('keeps a payment delivered twice only once', async () => {
    const capture = aCapture();

    await CapturePaymentUseCase(repository).execute(capture);
    await CapturePaymentUseCase(repository).execute(capture);

    expect(repository.payments()).toHaveLength(1);
  });

  it('refuses an invalid capture', async () => {
    const result = await CapturePaymentUseCase(repository).execute(aCapture({ id: 'payment-1' }));

    expect(result).toBeFailureWithErrors([IdErrors.invalid]);
    expect(repository.payments()).toEqual([]);
  });

  it('reports a payment that could not be kept', async () => {
    repository.isFailing(['storage-full']);

    expect(await CapturePaymentUseCase(repository).execute(aCapture())).toBeFailureWithErrors(['storage-full']);
  });
});
