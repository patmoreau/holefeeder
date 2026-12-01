using System.Text.Json;

using Holefeeder.Service.Dashboard.Core.GetDashboardAccounts;
using Holefeeder.Service.Shared.Api;
using Holefeeder.Service.Support.Core;

using Microsoft.AspNetCore.Mvc;

namespace Holefeeder.Service.Dashboard.Api.GetDashboardAccounts;

internal static class GetDashboardAccountsEndpoint
{
    private const string ReadUserPolicy = "ReadUser";

    public static IEndpointRouteBuilder MapGetDashboardAccounts(this IEndpointRouteBuilder app)
    {
        app.MapGet("api/v2/dashboard/accounts", HandlerAsync)
            .Produces<IReadOnlyList<DashboardAccountResponse>>()
            .Produces(StatusCodes.Status401Unauthorized)
            .WithTags("Dashboard")
            .WithName("GetDashboardAccounts")
            .RequireAuthorization(ReadUserPolicy);

        return app;
    }

    private static async Task<IResult> HandlerAsync(
        [FromQuery(Name = "asOfDate")] string? asOfDateRaw,
        UserContextAccessor userContextAccessor,
        TimeProvider timeProvider,
        GetDashboardAccountsUseCase useCase,
        CancellationToken cancellationToken)
    {
        var today = AsOfDate.Resolve(asOfDateRaw, timeProvider);
        if (today.IsFailure)
        {
            return ApiResult.ToProblem(today.Error);
        }

        var request = new GetDashboardAccountsRequest(userContextAccessor.Current, today.Value);

        var accountsResult = await useCase.HandleAsync(request, cancellationToken);
        if (accountsResult.IsFailure)
        {
            return ApiResult.ToProblem(accountsResult.Error);
        }

        return Results.Ok(accountsResult.Value.Select(account => new DashboardAccountResponse(
            account.Id.Value,
            account.Name,
            JsonNamingPolicy.CamelCase.ConvertName(account.Caption.ToString()),
            account.Balance,
            account.ProjectedBalance,
            account.Updated)).ToList());
    }
}
