using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.Insights.Core.GetProjection;

internal sealed record Projection(
    int BaselinePeriods,
    Period LastCompletedPeriod,
    decimal Income,
    decimal Spending,
    decimal Net,
    IReadOnlyList<PeriodFlow> History,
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
        var completed = PeriodSequence.From(current, settings, -count.Value, count.Value);
        var firstActivity = income.Concat(spending).Select(entry => entry.Date).DefaultIfEmpty(DateOnly.MaxValue).Min();
        var history = completed
            .Where(period => period.End >= firstActivity)
            .Select(period => PeriodFlow.Of(period, income, spending))
            .ToList();
        var basis = baseline == ProjectionBaseline.LastPeriod ? history.TakeLast(1).ToList() : history;
        var perPeriod = PeriodFlow.Of(
            current, AverageOf(basis.Select(flow => flow.Income)), AverageOf(basis.Select(flow => flow.Spending)));

        return new Projection(
            basis.Count,
            completed[^1],
            perPeriod.Income,
            perPeriod.Spending,
            perPeriod.Net,
            history,
            PeriodSequence.From(current, settings, 0, count.Value).Select(period => perPeriod with { Period = period }).ToList(),
            perPeriod.Income * count.Value,
            perPeriod.Spending * count.Value,
            perPeriod.Net * count.Value,
            RangeOption.Offered(settings));
    }

    private static decimal AverageOf(IEnumerable<decimal> amounts) =>
        Math.Round(amounts.DefaultIfEmpty(0).Average(), 2, MidpointRounding.AwayFromZero);
}
