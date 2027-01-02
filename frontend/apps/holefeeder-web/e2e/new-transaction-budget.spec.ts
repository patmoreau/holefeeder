import { expect, type Page, test } from '@playwright/test';
import { signedIn } from './support/auth';
import { aBudget, tone } from './support/budgets';

const dining = { id: '3f2504e0-4f89-11d3-9a0c-0305e82c3312', name: 'Dining', color: '#FF9500', type: 'expense' };
const gifts = { id: '3f2504e0-4f89-11d3-9a0c-0305e82c3314', name: 'Gifts', color: '#FF2D55', type: 'expense' };
const salary = { id: '3f2504e0-4f89-11d3-9a0c-0305e82c3313', name: 'Salary', color: '#007AFF', type: 'gain' };

const before = aBudget({ id: dining.id });
const untracked = { outcome: 'notTracked', before: null, after: null };

const previews: Record<string, unknown> = {
  '0.00': { outcome: 'unchanged', before, after: before },
  '35': { outcome: 'exceeds', before, after: { ...before, used: 263, remaining: 0, excess: 13, usedPercentage: 106, status: 'over' } },
};

const withForm = async (page: Page) => {
  const requests: Record<string, string>[] = [];
  await page.route('**/gateway/api/v2/transactions/new-transaction-options', (route) =>
    route.fulfill({ json: { accounts: [{ id: 'a1', name: 'Chequing' }], categories: [dining, gifts, salary] } })
  );
  await page.route('**/gateway/api/v2/transactions/tag-suggestions**', (route) => route.fulfill({ json: [] }));
  await page.route('**/gateway/api/v2/category-budgets/purchase-preview?*', (route) => {
    const query = Object.fromEntries(new URL(route.request().url()).searchParams);
    requests.push(query);
    return route.fulfill({ json: query.categoryId === dining.id ? (previews[query.amount] ?? untracked) : untracked });
  });
  await page.goto('/');
  await page.getByTestId('dashboard-new-transaction').click();
  return requests;
};

test.describe('New transaction budget', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: new Date('2026-11-17T10:00:00') });
    await signedIn(page);
  });

  test('ShouldShowWhatIsLeftBeforeAnAmountIsTyped', async ({ page }) => {
    await withForm(page);

    await expect(page.getByTestId('new-transaction-budget')).toHaveText('$22.00 left');
  });

  test('ShouldWarnWhenThePurchaseGoesOverTheBudget', async ({ page }) => {
    const requests = await withForm(page);

    await page.getByTestId('new-transaction-amount').fill('35');

    const note = page.getByTestId('new-transaction-budget');
    await expect(note.getByTestId('budget-status')).toHaveText('This purchase goes over the budget by $13.00');
    await expect(note.getByTestId('budget-status')).toHaveCSS('color', tone.negative);
    await expect(note).toContainText('$22.00 left of $250.00 before this purchase');
    await expect(page.getByTestId('new-transaction-save')).toBeEnabled();
    expect(requests.at(-1)).toEqual({ categoryId: dining.id, date: '2026-11-17', amount: '35', asOfDate: '2026-11-17' });
  });

  test('ShouldShowNothing_WhenTheCategoryHasNoBudget', async ({ page }) => {
    await withForm(page);
    await expect(page.getByTestId('new-transaction-budget')).toBeVisible();

    await page.getByTestId('new-transaction-category').click();
    await page.getByRole('option', { name: 'Gifts' }).click();

    await expect(page.getByTestId('new-transaction-budget')).toHaveCount(0);
  });

  for (const type of ['Income', 'Transfer'])
    test(`ShouldShowNothing_For${type}`, async ({ page }) => {
      await withForm(page);
      await expect(page.getByTestId('new-transaction-budget')).toBeVisible();

      await page.getByRole('button', { name: type }).click();

      await expect(page.getByTestId('new-transaction-budget')).toHaveCount(0);
    });
});
