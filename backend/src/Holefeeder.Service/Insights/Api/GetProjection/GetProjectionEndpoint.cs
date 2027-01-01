using Holefeeder.Service.Insights.Core.GetProjection;
using Holefeeder.Service.Shared.Api;
using Holefeeder.Service.Support.Core;

using Microsoft.AspNetCore.Mvc;

namespace Holefeeder.Service.Insights.Api.GetProjection;

internal static class GetProjectionEndpoint
{
    private const string ReadUserPolicy = "ReadUser";

    public static IEndpointRouteBuilder MapGetProjection(this IEndpointRouteBuilder app)
    {
        app.MapGet("api/v2/insights/projection", HandlerAsync)
            .Produces<ProjectionResponse>()
            .ProducesValidationProblem()
            .Produces(StatusCodes.Status401Unauthorized)
            .WithTags("Insights")
            .WithName("GetProjection")
            .RequireAuthorization(ReadUserPolicy);

        return app;
    }

    private static async Task<IResult> HandlerAsync(
        [AsParameters] GetProjectionRequestRaw rawRequest,
        [FromQuery(Name = "asOfDate")] string? asOfDateRaw,
        UserContextAccessor userContextAccessor,
        TimeProvider timeProvider,
        GetProjectionUseCase useCase,
        CancellationToken cancellationToken)
    {
        var today = AsOfDate.Resolve(asOfDateRaw, timeProvider);
        if (today.IsFailure)
        {
            return ApiResult.ToProblem(today.Error);
        }

        var requestResult = GetProjectionRequestRaw.ToGetProjectionRequest(rawRequest, userContextAccessor.Current, today.Value);
        if (requestResult.IsFailure)
        {
            return ApiResult.ToProblem(requestResult.Error);
        }

        var projectionResult = await useCase.HandleAsync(requestResult.Value, cancellationToken);
        return projectionResult.IsFailure
            ? ApiResult.ToProblem(projectionResult.Error)
            : Results.Ok(ProjectionResponse.From(projectionResult.Value));
    }
}
