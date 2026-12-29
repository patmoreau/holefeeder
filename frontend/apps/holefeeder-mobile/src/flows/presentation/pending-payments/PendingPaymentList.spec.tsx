import { DateOnly, Money } from '@holefeeder/shared/core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';
import { Alert } from 'react-native';
import { aPendingPayment } from '@/flows/core/pending-payments/__tests__/pending-payment-for-test';
import { PendingPaymentsRepositoryInMemory } from '@/flows/core/pending-payments/__tests__/pending-payments-repository-in-memory';
import { PendingPaymentList } from '@/flows/presentation/pending-payments/PendingPaymentList';
import { RepositoryContextForTest } from '@/shared/repositories/__tests__/RepositoryContextForTest';
import { aLightThemeState } from '@/shared/theme/__tests__/theme-state-for-test';
import { ThemeProviderForTest } from '@/shared/theme/__tests__/ThemeProviderForTest';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/shared/today/core/use-today', () => ({ useToday: () => '2026-12-28' }));
jest.mock('@/shared/presentation/core/use-local-formatter', () => ({
  useLocaleFormatter: () => ({ currentLocale: 'en-CA', currencyCode: 'CAD' }),
}));

describe('PendingPaymentList', () => {
  const payment = aPendingPayment({
    date: DateOnly.valid('2026-12-28'),
    amount: Money.valid(48.37),
    merchant: 'Toy Store 101',
    card: 'Sample Bank Visa Infinite',
  });
  let repository: PendingPaymentsRepositoryInMemory;

  const renderList = () =>
    render(
      <ThemeProviderForTest overrides={aLightThemeState()}>
        <RepositoryContextForTest repositories={{ pendingPaymentRepository: repository }}>
          <PendingPaymentList />
        </RepositoryContextForTest>
      </ThemeProviderForTest>
    );

  beforeEach(() => {
    jest.clearAllMocks();
    repository = PendingPaymentsRepositoryInMemory();
  });

  it('shows nothing while no payment is pending', async () => {
    await renderList();

    expect(screen.queryByText('pendingPayments.title')).toBeNull();
  });

  it('shows the merchant, the amount and the card of a pending payment', async () => {
    repository.add(payment);

    await renderList();

    expect(screen.getByText('pendingPayments.title')).toBeOnTheScreen();
    expect(screen.getByText('Toy Store 101')).toBeOnTheScreen();
    expect(screen.getByText('$48.37')).toBeOnTheScreen();
    expect(screen.getByText('Sample Bank Visa Infinite')).toBeOnTheScreen();
  });

  it('says what is missing from a payment', async () => {
    repository.add({ ...payment, amount: undefined, merchant: '' });

    await renderList();

    expect(screen.getByText('pendingPayments.unknownMerchant')).toBeOnTheScreen();
    expect(screen.getByText('pendingPayments.missingAmount')).toBeOnTheScreen();
  });

  it('opens the purchase form of the payment', async () => {
    repository.add(payment);
    await renderList();

    await fireEvent.press(screen.getByText('Button'));

    expect(router.push).toHaveBeenCalledWith({ pathname: '/(app)/Purchase', params: { pendingPaymentId: payment.id } });
  });

  it('discards a payment only once confirmed', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    repository.add(payment);
    await renderList();

    await fireEvent.press(screen.getByText('swipeableActions.delete'));
    expect(repository.payments()).toEqual([payment]);

    await React.act(async () => alert.mock.calls[0][2]?.find((button) => button.style === 'destructive')?.onPress?.());
    expect(repository.payments()).toEqual([]);
  });
});
