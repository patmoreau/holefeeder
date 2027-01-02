---
path: docs/business-rules/statistics.md
domain: statistics
last-reviewed: 2026-11
---

# Statistics Rules

## Concepts

Statistics are **read-only, derived views** over a user's transactions. They never
create, mutate, or store aggregated data — every figure is computed on demand from
the underlying transactions and categories. All figures are scoped to the
authenticated user.

There are two statistics surfaces:

- **Backend statistics** (`api/v2/.../statistics`) — served by the .NET API and
  consumed by the web app. Two endpoints: per-category yearly statistics and a
  period summary.
- **Mobile insights** — computed locally in the mobile app against the PowerSync
  SQLite mirror. Two views: category spending and tag spending, each pairing the
  current period's spend with an average over previous periods.

Both surfaces treat **only non-system, expense-type categories** as spending, and
only for the two spending views (category/tag). The summary endpoint reports gains
and expenses separately.

---

## Category Statistics (backend — yearly)

`GET api/v2/categories/statistics` — per expense category, spend broken down by year
and by month within each year.

**Rules:**

- Only **non-system** categories are included (`!category.System`).
- Only categories whose type **is an expense** appear in the result; gains are
  dropped.
- Transactions are grouped by category → year → month, then rolled up to a yearly
  total and a list of monthly totals.
- **`MonthlyAverage`** = total spend across all returned years ÷ total number of
  months that actually have transactions, rounded to 2 decimals. Months with no
  transactions are **not** counted in the denominator.
- Results are ordered by category name.
- A category with no transactions does not appear (inner join to transactions).

## Summary Statistics (backend — period)

`GET api/v2/summary/statistics?from={date}&to={date}` — gains vs. expenses across a
requested date range, reported as three data points.

**Rules:**

- `from` and `to` are both **required** — an empty/unparseable value fails
  validation.
- The interval type and frequency are **derived from the range** (`from`..`to`),
  not supplied by the caller.
- Transactions are summed per category type (Gain, Expense) per interval bucket.
- The response carries three `SummaryValue`s, each with a gain and an expense total:
  - **Last** — the period immediately *before* `from` (one iteration back).
  - **Current** — the period starting at `from`.
  - **Average** — mean of all buckets in range = Σ(bucket values) ÷ bucket count,
    rounded to 2 decimals; **0** when there are no buckets.
- A period with no matching transactions reports **0** (not missing).
- Unlike the category/tag views, the summary includes **system categories** (e.g.
  transfers contribute to gains/expenses).

## Dashboard Summary (backend — current period)

`GET api/v2/dashboard/summary` — the current period's spending, net flow and projected
net flow, for the dashboard header.

**Rules:**

- Today is the client's `asOfDate` (see [Settings — Concepts](settings.md#concepts)).
- The current period is the one containing today, from the user's settings (effective
  date, interval type, frequency); monthly from today when the user has none.
- Only **non-system** categories are included.
- Transactions are summed per category type per period, the periods stepping from the
  start of the current one.
- **`currentExpenses`** / **`currentGains`** — totals of the current period.
- **`averageExpenses`** — mean of every period that has expenses, current and future
  ones included, rounded to 2 decimals; **0** when there are none.
- **`expenseVariation`** = current − average; **`expenseVariationPercentage`** = its
  share of the average (2 decimals; **0** when the average is 0).
- **`netFlow`** = current gains − current expenses.
- **`projectedNetFlow`** = net flow + every unpaid occurrence of every active cashflow
  up to the end of the period, gains added and expenses subtracted. Unpaid follows
  [Cashflow — Upcoming Occurrences](cashflow.md#upcoming-occurrences), so overdue
  occurrences count too. The mobile app computes the same figure locally.

## Spending Breakdown (backend — insights)

`GET api/v2/insights/spending` — the web Insights spending page: the current period's
spending against its average, by category and by tag. The backend mirror of
[Category Spending](#category-spending-mobile-insight) and
[Tag Spending](#tag-spending-mobile-insight).

**Rules:**

- The current period contains today, from the user's settings; monthly from today
  when the user has none.
- Only **non-system, expense** categories and their transactions count.
- **`current`**, **`average`**, **`variation`** and **`variationPercentage`** follow
  the [Dashboard Summary](#dashboard-summary-backend--current-period) expense rules.
- **Categories** — every non-system expense category, with its budget, its spending
  this period (`amount`) and its `average` per
  [Previous-period averaging](#previous-period-averaging), rounded to cents. Ordered
  by average desc, then amount desc, then name.
- **`budgetStatus`** is `none` when the category has no budget, `over` when its
  amount is above the budget and `under` otherwise; **`budgetPercentage`** = amount ÷
  budget × 100, rounded to a whole number, 0 without a budget.
- Each category also lists its **tags this period** with their amounts, ordered by
  amount desc, then tag — the combined category and tag view.
- **Tags** — split, trimmed and averaged as in [Tag Spending](#tag-spending-mobile-insight);
  a tag seen only in previous periods is listed with amount 0. Same ordering.

## Income Breakdown (backend — insights)

`GET api/v2/insights/income` — the web Insights income page. Same shape and rules as
the [Spending Breakdown](#spending-breakdown-backend--insights), over **non-system,
gain** categories, so transfers in are excluded. Income above the average is good.

## Insights Overview (backend — insights)

`GET api/v2/insights/overview?periods=3|6|12` — the web Insights page: the net this
period and the income vs expenses series behind the chart. The backend mirror of
[Net This Period](#net-this-period-mobile-insight) and
[Income vs Expenses Series](#income-vs-expenses-series-mobile-insight).

**Rules:**

- Only **non-system** categories count, so transfers are excluded.
- **`income`**, **`spending`** and **`net`** = income − spending are the current
  period's totals. **`outcome`** is `saved` (with **`savedPercentage`** = net ÷
  income × 100, rounded to a whole number), `overspent`, `brokeEven`, or `none` when
  the period has no activity.
- **`periods`** is 3, 6 or 12, default 6; any other value is rejected with 400.
- **`series`** holds the last N periods ending with the current one, oldest first;
  a period with no transactions reports 0 income and 0 spending. Each period also
  carries its **`net`** = income − spending. A `oneTime` budget
  steps back one day at a time.
- **`totalIncome`**, **`totalSpending`** and **`totalNet`** sum the series.
- **`range`** describes the N periods in the budget's unit (`day`, `week`, `month`,
  `year`), in years when it is a whole number of them, for the client to label.
- **`ranges`** describes every offered count (3, 6, 12) the same way, for the
  client's range switch.

## Insights Projection (backend — insights)

`GET api/v2/insights/projection?periods=3|6|12&baseline=average|lastPeriod` — the web
Projection card: the past periods, then what the coming ones look like if income and
spending stay as they were.

**Rules:**

- Only **non-system** categories count, so transfers are excluded.
- **`baseline`** is `average` (default), the mean of the last N completed periods, N
  being the projected **`periods`** (default 6), or `lastPeriod`, the last completed
  period alone. Any other value of either is rejected with 400.
- The current period is unfinished, so it is never part of the baseline; neither are
  future transactions.
- The average starts at the first period with income or spending when the history is
  shorter than N. From there on, a period with no transactions counts as 0.
- **`income`**, **`spending`** and **`net`** are the baseline of one period, rounded to
  cents. The projection multiplies the rounded amounts, so the totals match them.
- **`history`** holds the last N completed periods with their real amounts, oldest
  first, whatever the baseline. It starts at the first period with income or spending.
- **`series`** holds the N projected periods, oldest first, **starting with the current
  one**, each with the baseline amounts. What the current period really holds so far is
  not shown, as it would look like a drop.
- **`totalIncome`**, **`totalSpending`** and **`totalNet`** sum the projected periods.
- **`baselinePeriods`** is how many completed periods the baseline covers; **0** means
  there is no completed period since the first activity, so nothing to project from.
  **`lastCompletedPeriod`** is the period before the current one.
- Periods follow the user's settings; a `oneTime` budget steps one day at a time.
- **`ranges`** describes the offered counts as in the
  [Insights Overview](#insights-overview-backend--insights).

---

## Category Spending (mobile insight)

Per expense category: how much was spent in the current period alongside the average
spend per previous period.

**Rules:**

- The **current period** is derived from the user's settings (effective anchor date,
  interval type, frequency) and the effective date passed in — the effective date is
  injected through the use-case, never read from `today()` inside the query.
- Only **non-system, expense** categories are considered
  (`c.system = 0 AND lower(c.type) = 'expense'`).
- **`spentAmount`** = sum of transaction amounts in the current period
  (`date >= start AND date <= end`).
- **`avgAmount`** = average spend over **previous complete periods** (see
  [Previous-period averaging](#previous-period-averaging)); `0` when there are no
  previous periods.
- Every matching category is returned even if it has no spend in any period (left
  joins), with amounts defaulting to `0`.
- Ordered by `avgAmount` desc, then `spentAmount` desc, then category name asc.
- `avgAmount` is rounded to whole cents in SQL; all amounts cross the boundary as
  `Money`.

## Category Budget Tracking

Per budgeted expense category: how much of its budget the current period has used, and
whether it needs attention.

**Rules:**

- Only **non-system, expense** categories with a budget **above zero** are tracked. A
  budget of 0.00 means the category needs no tracking: it shows its spending only.
- **`spent`** = transactions dated in the current period, first and last day included.
- **`upcoming`** = the category's unpaid bills due by the end of the period, per
  [Cashflow — Upcoming Occurrences](cashflow.md#upcoming-occurrences), so overdue bills
  count. Paying a bill moves it from `upcoming` to `spent`.
- **`used`** = `spent` + `upcoming`; **`remaining`** = budget − `used`, never below zero;
  **`excess`** = `used` − budget, never below zero.
- **`elapsed`** = days of the period passed, today included, ÷ days in the period.
- **`status`**, first match wins:
  1. `over` — `spent` is above the budget;
  2. `overExpected` — `used` is above the budget: the bills still due will exceed it;
  3. `used` — `used` equals the budget;
  4. `watch` — `used` is at least 80% of the budget and its share is above `elapsed`;
  5. `onTrack` — anything else.
- The percentage shown is rounded down up to the budget and up beyond it, so only an
  exactly used budget reads 100%.
- The dashboard lists the 3 most used categories whose status is `watch`, `used`,
  `overExpected` or `over`, and nothing when there are none.
- The purchase form previews an expense dated in the current period on its category's
  budget, as if it were already spent. It informs only: saving is never blocked.
- Budget warnings (mobile only) are notifications, off until turned on in Settings. Each category sends
  at most one per level and period: `watch` covers the `watch`, `used` and `overExpected`
  statuses, `over` covers `over`. Once `over` was sent, `watch` is no longer sent for that
  period. They are sent only while the app runs.

## Category Income (mobile insight)

Per gain category: how much was received in the current period alongside the average
received per previous period. The mirror of category spending.

**Rules:**

- Same period, averaging, rounding and ordering rules as category spending, with
  **`receivedAmount`** in place of `spentAmount`.
- Only **non-system, gain** categories are considered
  (`c.system = 0 AND lower(c.type) = 'gain'`), so transfers in are excluded.
- Income categories carry no budget; none is reported.

## Income vs Average (mobile insight)

The badge on the Income page header: this period's income against the average.

**Rules:**

- **Average income** is the mean of the per-period gain totals in the mobile summary,
  computed the same way as average spending (every period bucket, the current one
  included).
- **Variation** = current income − average income, in whole cents, shown unsigned
  with its percentage of the average (two decimals; `0` when the average is `0`).
- The direction is the opposite of spending: income **above** the average is good,
  **below** is flagged.
- Hidden when the average rounds to zero cents (no history).

## Tag Spending (mobile insight)

Same shape as category spending, but grouped by **tag** instead of category.

**Rules:**

- A transaction's `tags` column is a comma-separated string; it is split into
  individual tags. Blank tags and empty tag strings are ignored.
- Only transactions on **non-system, expense** categories contribute.
- **`spentAmount`** and **`avgAmount`** follow the same definitions as category
  spending.
- A tag that appears **only in previous periods** (no current spend) is still
  returned, with `spentAmount = 0` and its historical average.
- Ordered by `avgAmount` desc, then `spentAmount` desc, then tag asc.

## Tag Income (mobile insight)

Same shape as tag spending, over income instead of spending.

**Rules:**

- Same tag splitting, averaging and ordering rules as tag spending, with
  **`receivedAmount`** in place of `spentAmount`.
- Only transactions on **non-system, gain** categories contribute, so transfers in
  are excluded.

## Income vs Expenses Series (mobile insight)

The data behind the Insights chart: income and expenses for each of the last N budget
periods.

**Rules:**

- Built from the mobile summary's per-period totals, so **non-system** categories
  only (transfers excluded).
- Periods follow the user's budget settings (anchor date, interval type, frequency);
  the last one is the period containing the effective date, the others step back one
  period at a time. Ordered oldest first.
- A period with no transactions reports `0` income and `0` expenses — never missing.
- N is the user's chosen range: **3, 6 or 12** periods, default 6, remembered across
  restarts. Each option is labelled by the time it covers — count × frequency in the
  budget's unit (days, weeks, months, years), expressed in years when it is a whole
  number of them (12 months, 52 weeks).
- Totals are added in whole cents. Data outside the N periods is ignored.
- The area between the two lines is shaded **surplus** where income is above
  expenses and **deficit** where expenses are above. A band ends exactly where the
  lines cross (linear interpolation between periods) or meet; where they are equal
  over a whole segment there is no band.

## Projection (mobile insight)

The mobile counterpart of [Insights Projection](#insights-projection-backend--insights),
computed on the device from the mobile summary so that it works offline. The rules are
the same: last N completed periods, then N projected periods starting with the current
one, from the average of those completed periods or the last one alone.

**Rules:**

- The choices are **Average** (default) or **Last period**, and **3, 6 (default) or 12**
  periods. Both are remembered across restarts, apart from the range of the history chart.
- Averages are rounded to whole cents before they are repeated and totalled.
- The net total is shown **unsigned**, colored by its direction, as in the history chart.
- With no completed period since the first activity, a message replaces the chart.

## Net This Period (mobile insight)

The Insights header: what is left of the current period's income after its spending.

**Rules:**

- Income and spending are the current period's totals from the mobile summary, which
  counts **non-system** categories only, so transfers between the user's own accounts
  are excluded.
- Computed in whole cents: **net** = income − spending.
- The amount is shown **unsigned**; the badge carries the direction:
  - **Saved** when net > 0, with **percentage** = net ÷ income × 100, rounded to a
    whole number (a one-cent surplus is "saved 0%").
  - **Overspent by** |net| when net < 0, including a period with spending and no
    income.
  - **Broke even** when net = 0 with some income or spending.
  - No badge when the period has neither income nor spending.

---

## Previous-period averaging

Shared by the category- and tag-spending mobile insights and the backend breakdown.

- **Previous periods** are the complete budget periods walked forward from the
  settings anchor up to — but **excluding** — the current period's start. A period
  counts only when its exclusive end (the next boundary) does not pass the current
  start.
- For a `oneTime` interval there are **no** previous periods, so `avgAmount` is
  always `0`.
- The average divides total spend by the number of periods **from the item's first
  active period through the last previous period** — leading zero-spend periods
  (before the item's first transaction) are excluded from the denominator. This
  mirrors the backend `MonthlyAverage` rule of not counting empty periods.
- Period ranges are **start-inclusive, end-exclusive** (`date >= start AND
  date < end`) for previous periods; the current period is **inclusive on both
  ends** (`date >= start AND date <= end`).

---

## Invariants

- Statistics are always **computed, never stored** — there is no aggregate table or
  cached total.
- Every query is scoped to the owning user; cross-user data never appears.
- The category- and tag-spending views count **only non-system expense categories**;
  gains and system categories (e.g. transfers) are excluded.
- Averages never count leading empty periods in the denominator — the divisor starts
  at the first period with activity.
- A missing/empty period contributes **0**, never a null or a skipped row.
- The spending trend (current spend compared with the average) is shown only when
  there is an average to compare with: an average that rounds to zero cents means
  no history, and the trend is hidden rather than shown as a meaningless change.