import { DateOnly, Money } from '@holefeeder/shared/core';
import * as Notifications from 'expo-notifications';
import { aCategoryAmounts } from '@/category-budgets/__tests__/category-amounts-for-test';
import { BudgetPeriod } from '@/category-budgets/core/budget-period';
import { CategoryBudget } from '@/category-budgets/core/category-budget';
import { BudgetWarning } from '@/category-budgets/core/warn-about-budgets/budget-warning';
import { BudgetWarningSenderErrors } from '@/category-budgets/core/warn-about-budgets/budget-warning-sender';
import { BudgetWarningSenderWithExpoNotifications, showBudgetWarningsWhileOpen } from './budget-warning-sender-with-expo-notifications';

const scheduleNotificationAsync = jest.mocked(Notifications.scheduleNotificationAsync);
const setNotificationHandler = jest.mocked(Notifications.setNotificationHandler);

describe('BudgetWarningSenderWithExpoNotifications', () => {
  const period = BudgetPeriod.of({ start: DateOnly.valid('2027-01-01'), end: DateOnly.valid('2027-01-31') }, DateOnly.valid('2027-01-10'));
  const category = aCategoryAmounts({ budgetAmount: Money.valid(100), spentAmount: Money.valid(140) });
  const warning = BudgetWarning.of(CategoryBudget.of(category, Money.ZERO, period.elapsedShare), period);
  const sender = BudgetWarningSenderWithExpoNotifications(() => ({ title: 'Loisirs : budget dépassé', body: 'Dépassé de 40 $' }));

  beforeEach(() => jest.clearAllMocks());

  it('shows the warning right away', async () => {
    scheduleNotificationAsync.mockResolvedValue('');

    expect(await sender.send(warning)).toBeSuccessWithValue(undefined);

    expect(scheduleNotificationAsync.mock.calls).toEqual([
      [
        {
          identifier: `budget-warning-${category.categoryId}`,
          content: { title: 'Loisirs : budget dépassé', body: 'Dépassé de 40 $' },
          trigger: null,
        },
      ],
    ]);
  });

  it('fails when iOS refuses the notification', async () => {
    scheduleNotificationAsync.mockRejectedValue(new Error('denied'));

    expect(await sender.send(warning)).toBeFailureWithErrors([BudgetWarningSenderErrors.sendFailed]);
  });

  it.each([
    ['budget-warning-1', true],
    ['due-badge-2027-01-10', false],
    ['pending-payment-1', false],
  ])('while the app is open, shows %s: %s', async (identifier, shown) => {
    showBudgetWarningsWhileOpen();

    const handler = setNotificationHandler.mock.calls[0][0];
    const behavior = await handler?.handleNotification({ request: { identifier } } as Notifications.Notification);

    expect(behavior).toEqual({ shouldShowBanner: shown, shouldShowList: shown, shouldPlaySound: false, shouldSetBadge: false });
  });
});
