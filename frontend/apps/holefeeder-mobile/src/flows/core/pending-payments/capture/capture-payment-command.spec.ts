import { DateOnly, DateOnlyErrors, IdErrors, Money } from '@holefeeder/shared/core';
import { anId } from '@holefeeder/shared/testkit';
import { CapturePaymentCommand } from '@/flows/core/pending-payments/capture/capture-payment-command';

const aCapture = (overrides?: Record<string, unknown>) => ({
  id: anId(),
  amount: '54,16\u00a0$',
  merchant: 'Epi Corner 12',
  card: 'Sample Bank Visa Infinite',
  capturedAt: new Date(2026, 11, 28, 14, 46, 47).getTime(),
  ...overrides,
});

describe('CapturePaymentCommand', () => {
  it('reads a captured payment', () => {
    const id = anId();

    expect(CapturePaymentCommand.create(aCapture({ id: id }))).toBeSuccessWithValue({
      id: id,
      date: DateOnly.valid('2026-12-28'),
      amount: Money.valid(54.16),
      merchant: 'Epi Corner 12',
      card: 'Sample Bank Visa Infinite',
    });
  });

  it.each(['12,50 $ US', '', undefined])('keeps a payment whose amount is %p, without an amount', (amount) => {
    const result = CapturePaymentCommand.create(aCapture({ amount: amount }));

    expect(result).toBeSuccessWithValue(expect.objectContaining({ merchant: 'Epi Corner 12', amount: undefined }));
  });

  it('trims the merchant and the card, and leaves them empty when missing', () => {
    const result = CapturePaymentCommand.create(aCapture({ merchant: ' Toy Store 101 ', card: undefined }));

    expect(result).toBeSuccessWithValue(expect.objectContaining({ merchant: 'Toy Store 101', card: '' }));
  });

  it('refuses a payment without a usable id', () => {
    expect(CapturePaymentCommand.create(aCapture({ id: 'payment-1' }))).toBeFailureWithErrors([IdErrors.invalid]);
  });

  it.each([undefined, 'yesterday', Number.NaN])('refuses a payment captured at %p', (capturedAt) => {
    expect(CapturePaymentCommand.create(aCapture({ capturedAt: capturedAt }))).toBeFailureWithErrors([DateOnlyErrors.invalid]);
  });

  it('dates a payment made just before midnight on the local day', () => {
    const justBeforeMidnight = new Date(2026, 11, 27, 23, 59, 59).getTime() + 0.938;

    expect(CapturePaymentCommand.create(aCapture({ capturedAt: justBeforeMidnight }))).toBeSuccessWithValue(
      expect.objectContaining({ date: DateOnly.valid('2026-12-27') })
    );
  });
});
