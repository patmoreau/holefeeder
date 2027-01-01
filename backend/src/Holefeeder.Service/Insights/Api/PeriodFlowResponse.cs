using Holefeeder.Service.Insights.Core;

namespace Holefeeder.Service.Insights.Api;

internal sealed record PeriodFlowResponse(PeriodResponse Period, decimal Income, decimal Spending, decimal Net)
{
    public static PeriodFlowResponse From(PeriodFlow flow) =>
        new(new PeriodResponse(flow.Period.Start, flow.Period.End), flow.Income, flow.Spending, flow.Net);
}
