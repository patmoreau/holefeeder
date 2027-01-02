using Holefeeder.Service.CategoryBudgets.Core.GetBudgetsToWatch;
using Holefeeder.Service.Shared.Api;
using Holefeeder.Service.Support.Core;

using Microsoft.AspNetCore.Mvc;

namespace Holefeeder.Service.CategoryBudgets.Api.GetBudgetsToWatch;

internal static class GetBudgetsToWatchEndpoint
{
    private const string ReadUserPolicy = "ReadUser";

    public static IEndpointRouteBuilder MapGetBudgetsToWatch(this IEndpointRouteBuilder app)
    {
        app.MapGet("api/v2/category-budgets/to-watch", HandlerAsync)
            .Produces<CurrentBudgetsResponse>()
            .Produces(StatusCodes.Status401Unauthorized)
            .WithTags("CategoryBudgets")
            .WithName("GetBudgetsToWatch")
            .RequireAuthorization(ReadUserPolicy);

        return app;
    }

    private static async Task<IResult> HandlerAsync(
        [FromQuery(Name = "asOfDate")] string? asOfDateRaw,
        UserContextAccessor userContextAccessor,
        TimeProvider timeProvider,
        GetBudgetsToWatchUseCase useCase,
        CancellationToken cancellationToken)
    {
        var today = AsOfDate.Resolve(asOfDateRaw, timeProvider);
        if (today.IsFailure)
        {
            return ApiResult.ToProblem(today.Error);
        }

        var budgetsResult = await useCase.HandleAsync(new GetBudgetsToWatchRequest(userContextAccessor.Current, today.Value), cancellationToken);
        return budgetsResult.IsFailure
            ? ApiResult.ToProblem(budgetsResult.Error)
            : Results.Ok(CurrentBudgetsResponse.From(budgetsResult.Value));
    }
}
