using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.Insights.Core.GetProjection;

internal sealed record Projection(
    bool HasPlan,
    IReadOnlyList<PeriodFlow> History,
    IReadOnlyList<PeriodFlow> Series,
    decimal TotalIncome,
    decimal TotalSpending,
    decimal TotalNet,
    IReadOnlyList<RangeOption> Ranges)
{
    public static Projection Of(PlannedFlows income, PlannedFlows spending, DateOnly today, PeriodSettings settings, PeriodCount count)
    {
        var current = Period.Containing(today, settings);
        var firstActivity = income.Entries.Concat(spending.Entries).Select(entry => entry.Date).DefaultIfEmpty(DateOnly.MaxValue).Min();
        var history = PeriodSequence.From(current, settings, -count.Value, count.Value)
            .Where(period => period.End >= firstActivity)
            .Select(period => PeriodFlow.Of(period, income.Entries, spending.Entries))
            .ToList();
        var series = PeriodSequence.From(current, settings, 0, count.Value)
            .Select((period, index) => Planned(period, index == 0 ? DateOnly.MinValue : period.Start))
            .ToList();
        var end = series[^1].Period.End;

        return new Projection(
            income.HasPlan(end) || spending.HasPlan(end),
            history,
            series,
            series.Sum(flow => flow.Income),
            series.Sum(flow => flow.Spending),
            series.Sum(flow => flow.Net),
            RangeOption.Offered(settings));

        PeriodFlow Planned(Period period, DateOnly dueFrom) =>
            PeriodFlow.Of(period, income.Within(period, dueFrom), spending.Within(period, dueFrom));
    }
}
