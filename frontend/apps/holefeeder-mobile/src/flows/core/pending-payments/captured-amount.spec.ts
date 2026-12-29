import { Money } from '@holefeeder/shared/core';
import { CapturedAmount, CapturedAmountErrors } from '@/flows/core/pending-payments/captured-amount';

describe('CapturedAmount', () => {
  it('reads an amount as a French Canadian phone writes it', () => {
    expect(CapturedAmount.parse('48,37\u00a0$')).toBeSuccessWithValue(Money.valid(48.37));
  });

  it('reads an amount with thousands separated by a comma', () => {
    expect(CapturedAmount.parse('$1,234.56')).toBeSuccessWithValue(Money.valid(1234.56));
  });

  it.each(['', '   ', '$', 'Payment'])('does not read an amount from %p', (text) => {
    expect(CapturedAmount.parse(text)).toBeFailureWithErrors([CapturedAmountErrors.unreadable]);
  });

  it.each(['12,50 $ US', 'US$12.50', '12,50 €', '€12.50', '-12,50 $', '($12.50)'])('does not take %p for a Canadian dollar amount', (text) => {
    expect(CapturedAmount.parse(text)).toBeFailureWithErrors([CapturedAmountErrors.unreadable]);
  });

  it.each(['0,00 $', '$0.00'])('does not read a payment of nothing from %p', (text) => {
    expect(CapturedAmount.parse(text)).toBeFailureWithErrors([CapturedAmountErrors.unreadable]);
  });

  it.each([
    ['$12.50', 12.5],
    ['12,50 $', 12.5],
    ['0,75\u00a0$', 0.75],
    ['$20', 20],
    ['1 234,56 $', 1234.56],
    ['1\u00a0234,56\u00a0$', 1234.56],
    ['1\u202f234,56\u00a0$', 1234.56],
    ['$1,234', 1234],
    ['$1,234,567.89', 1234567.89],
  ])('reads %p as %p', (text, amount) => {
    expect(CapturedAmount.parse(text)).toBeSuccessWithValue(Money.valid(amount));
  });
});
