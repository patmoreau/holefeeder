using System.Text.Json;

using Holefeeder.Service.Insights.Core.GetOverview;

namespace Holefeeder.Service.Insights.Api.GetOverview;

internal sealed record OverviewResponse(
    PeriodResponse Period,
    decimal Income,
    decimal Spending,
    decimal Net,
    string Outcome,
    int SavedPercentage,
    IReadOnlyList<PeriodFlowResponse> Series,
    decimal TotalIncome,
    decimal TotalSpending,
    decimal TotalNet,
    RangeResponse Range,
    IReadOnlyList<RangeOptionResponse> Ranges)
{
    public static OverviewResponse From(Overview overview) =>
        new(
            new PeriodResponse(overview.Period.Start, overview.Period.End),
            overview.Income,
            overview.Spending,
            overview.Net,
            JsonNamingPolicy.CamelCase.ConvertName(overview.Outcome.ToString()),
            overview.SavedPercentage,
            overview.Series.Select(PeriodFlowResponse.From).ToList(),
            overview.TotalIncome,
            overview.TotalSpending,
            overview.TotalNet,
            RangeResponse.From(overview.Range),
            overview.Ranges.Select(RangeOptionResponse.From).ToList());
}
