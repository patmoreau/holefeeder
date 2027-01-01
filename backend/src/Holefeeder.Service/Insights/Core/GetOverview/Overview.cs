using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.Insights.Core.GetOverview;

internal enum NetOutcome
{
    None,
    Saved,
    Overspent,
    BrokeEven
}

internal sealed record Overview(
    Period Period,
    decimal Income,
    decimal Spending,
    decimal Net,
    NetOutcome Outcome,
    int SavedPercentage,
    IReadOnlyList<PeriodFlow> Series,
    decimal TotalIncome,
    decimal TotalSpending,
    decimal TotalNet,
    RangeSpan Range,
    IReadOnlyList<RangeOption> Ranges)
{
    public static Overview Of(
        IReadOnlyList<InsightEntry> income, IReadOnlyList<InsightEntry> spending, DateOnly today, PeriodSettings settings, PeriodCount count)
    {
        var current = Period.Containing(today, settings);
        var (_, currentIncome, currentSpending, net) = PeriodFlow.Of(current, income, spending);
        var outcome = OutcomeOf(currentIncome, currentSpending, net);
        var savedPercentage = outcome == NetOutcome.Saved ? (int)Math.Round(net / currentIncome * 100, MidpointRounding.AwayFromZero) : 0;

        var series = PeriodSequence.From(current, settings, 1 - count.Value, count.Value)
            .Select(period => PeriodFlow.Of(period, income, spending))
            .ToList();
        var totalIncome = series.Sum(flow => flow.Income);
        var totalSpending = series.Sum(flow => flow.Spending);

        return new Overview(
            current,
            currentIncome,
            currentSpending,
            net,
            outcome,
            savedPercentage,
            series,
            totalIncome,
            totalSpending,
            totalIncome - totalSpending,
            RangeSpan.Of(count.Value, settings),
            RangeOption.Offered(settings));
    }

    private static NetOutcome OutcomeOf(decimal income, decimal spending, decimal net) =>
        (income, spending, net) switch
        {
            (0, 0, _) => NetOutcome.None,
            (_, _, > 0) => NetOutcome.Saved,
            (_, _, < 0) => NetOutcome.Overspent,
            _ => NetOutcome.BrokeEven
        };
}
