import { Money, Result } from '@holefeeder/shared/core';

export const CapturedAmountErrors = {
  unreadable: 'captured-amount-unreadable',
};

const DOLLARS = /^\$?(\d+(?:[.,]\d{3})*)(?:[.,](\d{2}))?\$?$/;

const parse = (text: string): Result<Money> => {
  const [, dollars = '0', cents = '00'] = text.replace(/\s/g, '').match(DOLLARS) ?? [];
  const amount = Number(`${dollars.replace(/[.,]/g, '')}.${cents}`);

  return amount > 0 ? Money.create(amount) : Result.failure([CapturedAmountErrors.unreadable]);
};

export const CapturedAmount = { parse: parse };
