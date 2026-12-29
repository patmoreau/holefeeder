import { E2ePayment } from '@/flows/events/payment-captured/e2e-payment';

describe('E2ePayment', () => {
  it('reads a payment from an E2E link', () => {
    const link = 'holefeeder://?e2e-payment=54%2C16%20%24&merchant=Epi%20Corner%2012&card=Visa';

    expect(E2ePayment.parseLink(link)).toEqual({ amount: '54,16 $', merchant: 'Epi Corner 12', card: 'Visa' });
  });

  it.each(['holefeeder:///Purchase', 'holefeeder://?e2e-auth-token=abc'])('ignores %p', (link) => {
    expect(E2ePayment.parseLink(link)).toBeUndefined();
  });
});
