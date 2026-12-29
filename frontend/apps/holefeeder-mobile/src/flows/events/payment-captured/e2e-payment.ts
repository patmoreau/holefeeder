import { LinkQuery } from '@/shared/core/link-query';

export type E2ePaymentCapture = {
  amount: string;
  merchant: string;
  card: string;
};

const parseLink = (link: string): E2ePaymentCapture | undefined => {
  const params = LinkQuery.parse(link.split('?')[1] ?? '');
  if (!params['e2e-payment']) return undefined;

  return { amount: params['e2e-payment'], merchant: params.merchant, card: params.card };
};

export const E2ePayment = {
  parseLink: parseLink,
};
