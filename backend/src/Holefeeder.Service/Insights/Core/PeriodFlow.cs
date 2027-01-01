using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.Insights.Core;

internal sealed record PeriodFlow(Period Period, decimal Income, decimal Spending, decimal Net)
{
    public static PeriodFlow Of(Period period, IReadOnlyList<InsightEntry> income, IReadOnlyList<InsightEntry> spending) =>
        Of(period, SumWithin(income, period), SumWithin(spending, period));

    public static PeriodFlow Of(Period period, decimal income, decimal spending) =>
        new(period, income, spending, income - spending);

    private static decimal SumWithin(IEnumerable<InsightEntry> entries, Period period) =>
        entries.Where(entry => entry.Date >= period.Start && entry.Date <= period.End).Sum(entry => entry.Amount);
}
