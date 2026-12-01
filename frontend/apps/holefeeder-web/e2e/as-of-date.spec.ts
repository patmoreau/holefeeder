import { expect, type Page, test } from '@playwright/test';
import { signedIn } from './support/auth';

const accountId = '3f2b8a1c-5d4e-4f6a-9b7c-8d9e0f1a2b3c';

const asOfDateOf = async (page: Page, path: string, endpoint: string) => {
  const request = page.waitForRequest((candidate) => new URL(candidate.url()).pathname.endsWith(endpoint));
  await page.goto(path);
  return new URL((await request).url()).searchParams.get('asOfDate');
};

test.describe('As of the user local date', () => {
  test.use({ timezoneId: 'America/Toronto' });

  test.beforeEach(async ({ page }) => {
    await signedIn(page);
    await page.clock.setFixedTime(new Date('2026-11-30T21:00:00-05:00'));
    await page.route('**/gateway/api/v2/**', (route) => route.fulfill({ status: 500 }));
  });

  const reads = [
    { name: 'DashboardSummary', path: '/', endpoint: '/api/v2/dashboard/summary' },
    { name: 'DashboardAccounts', path: '/', endpoint: '/api/v2/dashboard/accounts' },
    { name: 'UpcomingFlows', path: '/', endpoint: '/api/v2/dashboard/upcoming' },
    { name: 'InsightsOverview', path: '/insights', endpoint: '/api/v2/insights/overview' },
    { name: 'SpendingInsights', path: '/insights/spending', endpoint: '/api/v2/insights/spending' },
    { name: 'IncomeInsights', path: '/insights/income', endpoint: '/api/v2/insights/income' },
    { name: 'BudgetSettings', path: '/settings', endpoint: '/api/v2/settings' },
    { name: 'AccountDetail', path: `/accounts/${accountId}`, endpoint: `/api/v2/accounts/${accountId}/detail` },
  ];

  for (const { name, path, endpoint } of reads) {
    test(`ShouldAskFor${name}AsOfTheUserLocalDate`, async ({ page }) => {
      expect(await asOfDateOf(page, path, endpoint)).toBe('2026-11-30');
    });
  }
});
