using System.Text.Json;

using Holefeeder.Service.Insights.Core;

namespace Holefeeder.Service.Insights.Api;

internal sealed record RangeResponse(string Unit, int Amount)
{
    public static RangeResponse From(RangeSpan range) =>
        new(JsonNamingPolicy.CamelCase.ConvertName(range.Unit.ToString()), range.Amount);
}

internal sealed record RangeOptionResponse(int Periods, RangeResponse Range)
{
    public static RangeOptionResponse From(RangeOption option) => new(option.Periods, RangeResponse.From(option.Range));
}
