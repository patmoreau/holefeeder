import { expect, type Page, test } from '@playwright/test';
import { signedIn } from './support/auth';
import { aBudget, tone, withBudgetsToWatch } from './support/budgets';

const leisure = aBudget({
  id: 'c2',
  name: 'Leisure',
  budget: 100,
  upcoming: 0,
  used: 140,
  remaining: 0,
  excess: 40,
  usedPercentage: 140,
  status: 'over',
});
const housing = aBudget({
  id: 'c3',
  name: 'Housing',
  budget: 1200,
  upcoming: 1200,
  used: 1200,
  remaining: 0,
  usedPercentage: 100,
  status: 'used',
});

const row = (page: Page, name: string) => page.getByTestId('dashboard-budget-to-watch').filter({ hasText: name });

test.describe('Dashboard budgets to watch', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-17T10:00:00'));
    await signedIn(page);
  });

  test('ShouldListTheBudgetsInTheOrderReceived', async ({ page }) => {
    let asOfDate: string | null = null;
    await withBudgetsToWatch(page, [leisure, housing, aBudget()]);
    page.on('request', (request) => {
      if (request.url().includes('/to-watch')) asOfDate = new URL(request.url()).searchParams.get('asOfDate');
    });

    await page.goto('/');

    const section = page.getByTestId('dashboard-budgets');
    await expect(section.getByText('Budgets to watch')).toBeVisible();
    await expect(section.getByTestId('dashboard-budget-to-watch')).toHaveText([/Leisure/, /Housing/, /Restaurants/]);
    await expect(section).toContainText('13 days left.');
    expect(asOfDate).toBe('2026-11-17');
  });

  test('ShouldTellWhatIsLeftOfEachBudget', async ({ page }) => {
    await withBudgetsToWatch(page, [leisure, housing, aBudget()]);

    await page.goto('/');

    await expect(row(page, 'Leisure').getByTestId('budget-status')).toHaveText('Over by $40.00');
    await expect(row(page, 'Leisure').getByTestId('budget-status')).toHaveCSS('color', tone.negative);
    await expect(row(page, 'Housing').getByTestId('budget-status')).toHaveText('Budget used');
    await expect(row(page, 'Restaurants').getByTestId('budget-status')).toHaveText('$22.00 left');
    await expect(row(page, 'Restaurants').getByTestId('budget-status')).toHaveCSS('color', tone.warning);
    await expect(row(page, 'Restaurants')).toContainText('$228.00 of $250.00');
    await expect(row(page, 'Restaurants')).toContainText('91%');
    await expect(row(page, 'Restaurants')).toContainText('Includes $80.00 upcoming');
    await expect(row(page, 'Leisure')).not.toContainText('upcoming');
  });

  test('ShouldOpenTheSpending', async ({ page }) => {
    await withBudgetsToWatch(page, [aBudget()]);
    await page.goto('/');

    await row(page, 'Restaurants').click();

    await expect(page).toHaveURL(/\/insights\/spending$/);
  });

  test('ShouldSayWhenItIsTheLastDay', async ({ page }) => {
    await withBudgetsToWatch(page, [aBudget()], 0);

    await page.goto('/');

    await expect(page.getByTestId('dashboard-budgets')).toContainText('Last day of the period.');
  });

  test('ShouldHideTheSection_WhenNoBudgetNeedsAttention', async ({ page }) => {
    await withBudgetsToWatch(page, []);
    const loaded = page.waitForResponse('**/category-budgets/to-watch*');

    await page.goto('/');
    await loaded;

    await expect(page.getByTestId('dashboard-page')).toBeVisible();
    await expect(page.getByTestId('dashboard-budgets')).toHaveCount(0);
  });

  test.describe('in French', () => {
    test.use({ locale: 'fr-CA' });

    test('ShouldShowTheBudgetsInFrench', async ({ page }) => {
      await withBudgetsToWatch(page, [leisure], 1);

      await page.goto('/');

      await expect(page.getByTestId('dashboard-budgets')).toContainText('Budgets à surveiller');
      await expect(page.getByTestId('dashboard-budgets')).toContainText('1 jour restant.');
      await expect(row(page, 'Leisure').getByTestId('budget-status')).toHaveText(/Dépassé de 40,00/);
    });
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 360, height: 640 } });

    test('ShouldNotScrollSideways', async ({ page }) => {
      await withBudgetsToWatch(page, [{ ...leisure, name: 'A very long category name that keeps going and going and going' }]);

      await page.goto('/');

      await expect(page.getByTestId('dashboard-budget-to-watch')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    });
  });
});
