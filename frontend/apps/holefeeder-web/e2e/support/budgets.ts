import type { Page } from '@playwright/test';

export const tone = { positive: 'rgb(46, 125, 50)', warning: 'rgb(176, 74, 0)', negative: 'rgb(211, 47, 47)' };

export const aBudget = (overrides: Record<string, unknown> = {}) => ({
  id: 'c1',
  name: 'Restaurants',
  color: '#FF9500',
  budget: 250,
  spent: 148,
  upcoming: 80,
  used: 228,
  remaining: 22,
  excess: 0,
  usedPercentage: 91,
  elapsedPercentage: 58.06,
  status: 'watch',
  ...overrides,
});

const currentBudgets = (categories: unknown[], daysLeft: number) => ({
  period: { start: '2026-11-01', end: '2026-11-30', daysLeft },
  categories,
});

export const withBudgets = (page: Page, categories: unknown[], daysLeft = 13) =>
  page.route('**/gateway/api/v2/category-budgets?*', (route) => route.fulfill({ json: currentBudgets(categories, daysLeft) }));

export const withBudgetsToWatch = (page: Page, categories: unknown[], daysLeft = 13) =>
  page.route('**/gateway/api/v2/category-budgets/to-watch*', (route) => route.fulfill({ json: currentBudgets(categories, daysLeft) }));
