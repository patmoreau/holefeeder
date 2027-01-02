using Holefeeder.Service.CategoryBudgets.Core.GetCategoryBudgets;
using Holefeeder.Service.Shared.Api;
using Holefeeder.Service.Support.Core;

using Microsoft.AspNetCore.Mvc;

namespace Holefeeder.Service.CategoryBudgets.Api.GetCategoryBudgets;

internal static class GetCategoryBudgetsEndpoint
{
    private const string ReadUserPolicy = "ReadUser";

    public static IEndpointRouteBuilder MapGetCategoryBudgets(this IEndpointRouteBuilder app)
    {
        app.MapGet("api/v2/category-budgets", HandlerAsync)
            .Produces<CurrentBudgetsResponse>()
            .Produces(StatusCodes.Status401Unauthorized)
            .WithTags("CategoryBudgets")
            .WithName("GetCategoryBudgets")
            .RequireAuthorization(ReadUserPolicy);

        return app;
    }

    private static async Task<IResult> HandlerAsync(
        [FromQuery(Name = "asOfDate")] string? asOfDateRaw,
        UserContextAccessor userContextAccessor,
        TimeProvider timeProvider,
        GetCategoryBudgetsUseCase useCase,
        CancellationToken cancellationToken)
    {
        var today = AsOfDate.Resolve(asOfDateRaw, timeProvider);
        if (today.IsFailure)
        {
            return ApiResult.ToProblem(today.Error);
        }

        var budgetsResult = await useCase.HandleAsync(new GetCategoryBudgetsRequest(userContextAccessor.Current, today.Value), cancellationToken);
        return budgetsResult.IsFailure
            ? ApiResult.ToProblem(budgetsResult.Error)
            : Results.Ok(CurrentBudgetsResponse.From(budgetsResult.Value));
    }
}
