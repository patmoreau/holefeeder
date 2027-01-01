import { expect, type Page, test } from '@playwright/test';
import { signedIn } from './support/auth';

const overviewRoute = '**/gateway/api/v2/insights/overview*';
const projectionRoute = '**/gateway/api/v2/insights/projection*';

const positive = 'rgb(46, 125, 50)';
const negative = 'rgb(211, 47, 47)';

const ranges = [
  { periods: 3, range: { unit: 'month', amount: 3 } },
  { periods: 6, range: { unit: 'month', amount: 6 } },
  { periods: 12, range: { unit: 'year', amount: 1 } },
];

const overview = {
  period: { start: '2026-11-01', end: '2026-11-30' },
  income: 4800,
  spending: 3559.63,
  net: 1240.37,
  outcome: 'saved',
  savedPercentage: 26,
  series: [{ period: { start: '2026-11-01', end: '2026-11-30' }, income: 4800, spending: 3559.63, net: 1240.37 }],
  totalIncome: 4800,
  totalSpending: 3559.63,
  totalNet: 1240.37,
  range: { unit: 'month', amount: 6 },
  ranges: ranges,
};

const month = (index: number) => {
  const day = (monthIndex: number, date: number) => new Date(Date.UTC(2026, monthIndex, date)).toISOString().slice(0, 10);
  return { start: day(index, 1), end: day(index + 1, 0) };
};

const november = 10;

const flow = (index: number, income: number, spending: number) => ({
  period: month(index),
  income: income,
  spending: spending,
  net: cents(income - spending),
});

const cents = (value: number) => Math.round(value * 100) / 100;

const aProjection = (income: number, spending: number, overrides: Record<string, unknown> = {}) => ({
  baselinePeriods: 6,
  lastCompletedPeriod: { start: '2026-10-01', end: '2026-10-31' },
  income: income,
  spending: spending,
  net: cents(income - spending),
  history: [flow(4, 4700, 4269.41), flow(5, 4800, 3600), flow(6, 4800, 4100), flow(7, 5200, 3900), flow(8, 4800, 5325), flow(9, 3900, 4420)],
  series: Array.from({ length: 6 }, (_, index) => flow(november + index, income, spending)),
  totalIncome: cents(income * 6),
  totalSpending: cents(spending * 6),
  totalNet: cents((income - spending) * 6),
  ranges: ranges,
  ...overrides,
});

const average = aProjection(4700, 4269.41);
const lastPeriod = aProjection(3900, 4420, { baselinePeriods: 1 });

const withInsights = async (page: Page, projections = { average: average, lastPeriod: lastPeriod }) => {
  const overviews: string[] = [];
  const requested: string[] = [];
  await page.route(overviewRoute, (route) => {
    overviews.push(new URL(route.request().url()).searchParams.get('periods') ?? '');
    return route.fulfill({ json: overview });
  });
  await page.route(projectionRoute, (route) => {
    const query = new URL(route.request().url()).searchParams;
    const baseline = query.get('baseline') as keyof typeof projections;
    requested.push(`${baseline}-${query.get('periods')}`);
    return route.fulfill({ json: projections[baseline] });
  });
  return { overviews: overviews, requested: requested };
};

const choice = (page: Page, testID: string, name: string) => page.getByTestId(testID).getByRole('button', { name: name });

test.describe('Insights projection', () => {
  test.beforeEach(async ({ page }) => {
    await signedIn(page);
  });

  test('ShouldProjectTheAverageByDefault', async ({ page }) => {
    const { requested } = await withInsights(page);

    await page.goto('/insights');

    await expect(page.getByTestId('insights-projection-section').getByText('Projection', { exact: true })).toBeVisible();
    await expect(page.getByTestId('insights-projection-baseline').getByRole('button')).toHaveText(['Average', 'Last period']);
    await expect(choice(page, 'insights-projection-baseline', 'Average')).toHaveAttribute('aria-pressed', 'true');
    await expect(choice(page, 'insights-projection-range', '6 months')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('insights-projection-total-income')).toHaveText('$28,200.00');
    await expect(page.getByTestId('insights-projection-total-expenses')).toHaveText('$25,616.46');
    await expect(page.getByTestId('insights-projection-total-net')).toHaveText('$2,583.54');
    await expect(page.getByTestId('insights-projection-total-net')).toHaveCSS('color', positive);
    await expect(page.getByTestId('insights-projection-note')).toHaveText(
      'Average of your last 6 completed periods: $4,700.00 income, $4,269.41 expenses per period'
    );
    await expect(page.getByTestId('insights-projection-chart-footnote')).toHaveText('Excludes transfers between your accounts');
    expect(new Set(requested)).toEqual(new Set(['average-6']));
  });

  test('ShouldSitBetweenTheHistoryAndThisPeriod', async ({ page }) => {
    await withInsights(page);

    await page.goto('/insights');

    const top = async (testID: string) => (await page.getByTestId(testID).boundingBox())!.y;
    await expect(page.getByTestId('insights-projection-chart')).toBeVisible();
    expect(await top('insights-projection-section')).toBeGreaterThan(await top('insights-chart-section'));
    expect(await top('insights-this-period')).toBeGreaterThan(await top('insights-projection-section'));
  });

  test('ShouldContinueTheHistoryWithTheProjection', async ({ page }) => {
    await withInsights(page);

    await page.goto('/insights');

    await expect(page.getByTestId('insights-projection-chart-x-label')).toHaveText([
      ...['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'],
      ...['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'],
    ]);
    await expect(page.getByTestId('insights-projection-chart-y-label')).toHaveText(['$0', '$2K', '$4K', '$6K']);
    await expect(page.getByTestId('insights-projection-chart-income')).toHaveAttribute('d', /^M[\d.]+,[\d.]+(L[\d.]+,[\d.]+){11}$/);
  });

  test('ShouldMarkTheProjectionFromTheCurrentPeriodOn', async ({ page }) => {
    await withInsights(page);

    await page.goto('/insights');

    const chart = page.getByTestId('insights-projection-chart');
    await expect(chart.getByTestId('insights-projection-chart-projected').getByText('Projected', { exact: true })).toBeVisible();
    await expect
      .poll(async () => {
        const area = (await chart.getByTestId('insights-projection-chart-projected-area').boundingBox())!;
        const label = (await chart.getByTestId('insights-projection-chart-x-label').nth(6).boundingBox())!;
        return Math.abs(area.x - (label.x + label.width / 2));
      })
      .toBeLessThan(2);
    await expect(page.getByTestId('insights-chart-projected')).toHaveCount(0);
  });

  test('ShouldNameTheProjectedTotals', async ({ page }) => {
    await withInsights(page);

    await page.goto('/insights');

    const chart = page.getByTestId('insights-projection-chart');
    for (const label of ['Projected income', 'Projected expenses', 'Projected net']) {
      await expect(chart.getByText(label, { exact: true })).toBeVisible();
    }
  });

  test('ShouldProjectTheLastPeriod', async ({ page }) => {
    const { requested } = await withInsights(page);
    await page.goto('/insights');

    await choice(page, 'insights-projection-baseline', 'Last period').click();

    await expect(page.getByTestId('insights-projection-total-net')).toHaveText('-$3,120.00');
    await expect(page.getByTestId('insights-projection-total-net')).toHaveCSS('color', negative);
    await expect(page.getByTestId('insights-projection-chart-band').last()).toHaveAttribute('data-kind', 'deficit');
    await expect(page.getByTestId('insights-projection-note')).toHaveText(
      'Last completed period, October 2026: $3,900.00 income, $4,420.00 expenses per period'
    );
    expect(requested.at(-1)).toBe('lastPeriod-6');
  });

  test('ShouldNameTheOnlyPeriodAveraged', async ({ page }) => {
    await withInsights(page, { average: aProjection(4700, 4269.41, { baselinePeriods: 1 }), lastPeriod: lastPeriod });

    await page.goto('/insights');

    await expect(page.getByTestId('insights-projection-note')).toHaveText(
      'Average of your last completed period: $4,700.00 income, $4,269.41 expenses per period'
    );
  });

  test('ShouldChangeItsRangeAlone', async ({ page }) => {
    const { overviews, requested } = await withInsights(page);
    await page.goto('/insights');

    await choice(page, 'insights-projection-range', '1 year').click();

    await expect.poll(() => requested.at(-1)).toBe('average-12');
    await expect(choice(page, 'insights-range', '6 months')).toHaveAttribute('aria-pressed', 'true');
    expect(new Set(overviews)).toEqual(new Set(['6']));
  });

  test('ShouldKeepItsRange_WhenTheHistoryRangeChanges', async ({ page }) => {
    const { overviews, requested } = await withInsights(page);
    await page.goto('/insights');
    await expect(page.getByTestId('insights-projection-chart')).toBeVisible();

    await choice(page, 'insights-range', '3 months').click();

    await expect.poll(() => overviews.at(-1)).toBe('3');
    await expect(choice(page, 'insights-projection-range', '6 months')).toHaveAttribute('aria-pressed', 'true');
    expect(new Set(requested)).toEqual(new Set(['average-6']));
  });

  test('ShouldRememberTheChoices', async ({ page }) => {
    const { requested } = await withInsights(page);
    await page.goto('/insights');
    await choice(page, 'insights-projection-baseline', 'Last period').click();
    await choice(page, 'insights-projection-range', '3 months').click();
    await expect.poll(() => requested.at(-1)).toBe('lastPeriod-3');
    const before = requested.length;

    await page.reload();

    await expect(choice(page, 'insights-projection-baseline', 'Last period')).toHaveAttribute('aria-pressed', 'true');
    await expect(choice(page, 'insights-projection-range', '3 months')).toHaveAttribute('aria-pressed', 'true');
    expect(new Set(requested.slice(before))).toEqual(new Set(['lastPeriod-3']));
  });

  test('ShouldFallBackToTheAverage_WhenTheStoredChoiceIsUnknown', async ({ page }) => {
    const { requested } = await withInsights(page);
    await page.addInitScript(() => localStorage.setItem('holefeeder.insights.projection.baseline', 'median'));

    await page.goto('/insights');

    await expect(choice(page, 'insights-projection-baseline', 'Average')).toHaveAttribute('aria-pressed', 'true');
    expect(new Set(requested)).toEqual(new Set(['average-6']));
  });

  test('ShouldExplainWhenThereIsNotEnoughHistory', async ({ page }) => {
    await withInsights(page, { average: aProjection(0, 0, { baselinePeriods: 0 }), lastPeriod: lastPeriod });

    await page.goto('/insights');

    await expect(page.getByTestId('insights-projection-empty')).toHaveText(
      'Not enough history yet. Your projection will show once you complete a period.'
    );
    await expect(page.getByTestId('insights-projection-chart')).toHaveCount(0);
  });

  test('ShouldShowTheProjectedPeriodWithTheKeyboard', async ({ page }) => {
    await withInsights(page);
    await page.goto('/insights');

    await page.getByTestId('insights-projection-chart-plot').focus();

    await expect(page.getByTestId('insights-projection-chart-tooltip-title')).toHaveText('April 2027 (projected)');
    await expect(page.getByTestId('insights-projection-chart-tooltip-income')).toHaveText(/Income.*\$4,700\.00/);
    await expect(page.getByTestId('insights-projection-chart-tooltip-net')).toHaveText('Saved $430.59');

    await page.keyboard.press('Home');
    await expect(page.getByTestId('insights-projection-chart-tooltip-title')).toHaveText('May 2026');
    await expect(page.getByTestId('insights-projection-chart-tooltip-net')).toHaveText('Saved $430.59');
  });

  test('ShouldOfferTheProjectionAsATable', async ({ page }) => {
    await withInsights(page);

    await page.goto('/insights');

    const rows = page.getByTestId('insights-projection-chart-table').locator('tbody tr');
    await expect(rows).toHaveCount(12);
    await expect(rows.nth(5)).toHaveText(/^October 2026\$3,900\.00\$4,420\.00$/);
    await expect(rows.nth(6)).toHaveText(/^November 2026 \(projected\)\$4,700\.00\$4,269\.41$/);
  });

  test('ShouldShowLoading', async ({ page }) => {
    await withInsights(page);
    await page.route(projectionRoute, () => undefined);

    await page.goto('/insights');

    await expect(page.getByTestId('insights-projection-loading')).toBeVisible();
    await expect(page.getByTestId('insights-chart')).toBeVisible();
  });

  test('ShouldReportAFailureToLoad_AndKeepTheRest', async ({ page }) => {
    await withInsights(page);
    await page.route(projectionRoute, (route) => route.fulfill({ status: 500 }));

    await page.goto('/insights');

    await expect(page.getByTestId('insights-projection-load-error')).toHaveText('The projection could not be loaded.');
    await expect(page.getByTestId('insights-chart')).toBeVisible();
    await expect(page.getByTestId('insights-income-link')).toBeVisible();
  });

  test.describe('late in the evening', () => {
    test.use({ timezoneId: 'America/Toronto' });

    test('ShouldAskForTheProjectionAsOfTheUserLocalDate', async ({ page }) => {
      await withInsights(page);
      await page.clock.setFixedTime(new Date('2026-11-30T21:00:00-05:00'));
      const request = page.waitForRequest(projectionRoute);

      await page.goto('/insights');

      expect(new URL((await request).url()).searchParams.get('asOfDate')).toBe('2026-11-30');
    });
  });

  test.describe('in French', () => {
    test.use({ locale: 'fr-CA' });

    test('ShouldShowTheProjectionInFrench', async ({ page }) => {
      await withInsights(page);

      await page.goto('/insights');

      await expect(page.getByTestId('insights-projection-baseline').getByRole('button')).toHaveText(['Moyenne', 'Dernière période']);
      await expect(page.getByTestId('insights-projection-chart-projected')).toHaveText('Prévu');
      await expect(page.getByTestId('insights-projection-chart').getByText('Revenus prévus', { exact: true })).toBeVisible();
      await expect(page.getByTestId('insights-projection-note')).toHaveText(
        /^Moyenne de vos 6 dernières périodes terminées : 4\s700,00\s\$ de revenus et 4\s269,41\s\$ de dépenses par période$/
      );
    });
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 360, height: 640 }, hasTouch: true });

    test('ShouldNotOverlapThePeriodLabels_OverAYear', async ({ page }) => {
      const year = {
        history: Array.from({ length: 12 }, (_, index) => flow(index - 2, 120, 90)),
        series: Array.from({ length: 12 }, (_, index) => flow(november + index, 100, 80)),
      };
      await withInsights(page, { average: aProjection(100, 80, year), lastPeriod: lastPeriod });

      await page.goto('/insights');

      const labels = page.getByTestId('insights-projection-chart-x-label');
      await expect(labels.last()).toHaveText('Oct');
      await expect
        .poll(() =>
          labels.evaluateAll((elements) => {
            const boxes = elements.map((element) => element.getBoundingClientRect());
            return boxes.slice(1).filter((box, index) => box.left < boxes[index].right).length;
          })
        )
        .toBe(0);
    });

    test('ShouldStackTheChoicesWithoutScrollingSideways', async ({ page }) => {
      await withInsights(page, { average: aProjection(1234567.89, 987654.32), lastPeriod: lastPeriod });

      await page.goto('/insights');

      const baseline = (await page.getByTestId('insights-projection-baseline').boundingBox())!;
      const range = (await page.getByTestId('insights-projection-range').boundingBox())!;
      expect(range.y).toBeGreaterThanOrEqual(baseline.y + baseline.height);
      expect(range.width).toBeCloseTo(baseline.width, 0);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBe(0);
    });
  });
});
