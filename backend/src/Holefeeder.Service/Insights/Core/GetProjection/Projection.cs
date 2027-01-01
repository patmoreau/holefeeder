using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.Insights.Core.GetProjection;

internal sealed record Projection(
    int BaselinePeriods,
    Period LastCompletedPeriod,
    decimal Income,
    decimal Spending,
    decimal Net,
    IReadOnlyList<PeriodFlow> Series,
    decimal TotalIncome,
    decimal TotalSpending,
    decimal TotalNet,
    IReadOnlyList<RangeOption> Ranges)
{
    public static Projection Of(
        IReadOnlyList<InsightEntry> income,
        IReadOnlyList<InsightEntry> spending,
        DateOnly today,
        PeriodSettings settings,
        PeriodCount count,
        ProjectionBaseline baseline)
    {
        var current = Period.Containing(today, settings);
        var completedCount = baseline == ProjectionBaseline.LastPeriod ? 1 : count.Value;
        var completed = PeriodSequence.From(current, settings, -completedCount, completedCount);
        var firstActivity = income.Concat(spending).Select(entry => entry.Date).DefaultIfEmpty(DateOnly.MaxValue).Min();
        var active = completed
            .Where(period => period.End >= firstActivity)
            .Select(period => PeriodFlow.Of(period, income, spending))
            .ToList();
        var perPeriod = PeriodFlow.Of(
            completed[^1], AverageOf(active.Select(flow => flow.Income)), AverageOf(active.Select(flow => flow.Spending)));

        var series = PeriodSequence.From(current, settings, 1, count.Value)
            .Select((period, index) => PeriodFlow.Of(period, perPeriod.Income * (index + 1), perPeriod.Spending * (index + 1)))
            .ToList();
        var total = series[^1];

        return new Projection(
            active.Count,
            completed[^1],
            perPeriod.Income,
            perPeriod.Spending,
            perPeriod.Net,
            series,
            total.Income,
            total.Spending,
            total.Net,
            RangeOption.Offered(settings));
    }

    private static decimal AverageOf(IEnumerable<decimal> amounts) =>
        Math.Round(amounts.DefaultIfEmpty(0).Average(), 2, MidpointRounding.AwayFromZero);
}
