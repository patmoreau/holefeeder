using DrifterApps.Seeds.FluentResult;

using Holefeeder.Service.Insights.Core;
using Holefeeder.Service.Insights.Core.GetProjection;

using Microsoft.AspNetCore.Mvc;

using User = Holefeeder.Service.Support.Core.User;

namespace Holefeeder.Service.Insights.Api.GetProjection;

internal sealed record GetProjectionRequestRaw([FromQuery(Name = "periods")] string? PeriodsRaw)
{
    public static Result<GetProjectionRequest> ToGetProjectionRequest(GetProjectionRequestRaw raw, User user, DateOnly today)
    {
        var periods = PeriodCount.Create(raw.PeriodsRaw);

        var validation = ResultAggregate.Create();
        if (periods.IsFailure)
        {
            validation.AddResult(periods.Error);
        }

        return validation.OnSuccess<GetProjectionRequest>(() => new GetProjectionRequest(user, today, periods.Value));
    }
}
