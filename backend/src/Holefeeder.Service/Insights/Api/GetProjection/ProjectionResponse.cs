using Holefeeder.Service.Insights.Core.GetProjection;

namespace Holefeeder.Service.Insights.Api.GetProjection;

internal sealed record ProjectionResponse(
    int BaselinePeriods,
    PeriodResponse LastCompletedPeriod,
    decimal Income,
    decimal Spending,
    decimal Net,
    IReadOnlyList<PeriodFlowResponse> History,
    IReadOnlyList<PeriodFlowResponse> Series,
    decimal TotalIncome,
    decimal TotalSpending,
    decimal TotalNet,
    IReadOnlyList<RangeOptionResponse> Ranges)
{
    public static ProjectionResponse From(Projection projection) =>
        new(
            projection.BaselinePeriods,
            new PeriodResponse(projection.LastCompletedPeriod.Start, projection.LastCompletedPeriod.End),
            projection.Income,
            projection.Spending,
            projection.Net,
            projection.History.Select(PeriodFlowResponse.From).ToList(),
            projection.Series.Select(PeriodFlowResponse.From).ToList(),
            projection.TotalIncome,
            projection.TotalSpending,
            projection.TotalNet,
            projection.Ranges.Select(RangeOptionResponse.From).ToList());
}
