using Holefeeder.Service.CategoryBudgets.Core.PreviewPurchase;
using Holefeeder.Service.Shared.Api;
using Holefeeder.Service.Support.Core;

namespace Holefeeder.Service.CategoryBudgets.Api.PreviewPurchase;

internal static class PreviewPurchaseEndpoint
{
    private const string ReadUserPolicy = "ReadUser";

    public static IEndpointRouteBuilder MapPreviewPurchase(this IEndpointRouteBuilder app)
    {
        app.MapGet("api/v2/category-budgets/purchase-preview", HandlerAsync)
            .Produces<PurchasePreviewResponse>()
            .Produces(StatusCodes.Status401Unauthorized)
            .ProducesValidationProblem()
            .WithTags("CategoryBudgets")
            .WithName("PreviewPurchase")
            .RequireAuthorization(ReadUserPolicy);

        return app;
    }

    private static async Task<IResult> HandlerAsync(
        [AsParameters] PreviewPurchaseRequestRaw rawRequest,
        UserContextAccessor userContextAccessor,
        TimeProvider timeProvider,
        PreviewPurchaseUseCase useCase,
        CancellationToken cancellationToken)
    {
        var requestResult = PreviewPurchaseRequestRaw.ToPreviewPurchaseRequest(rawRequest, userContextAccessor.Current, timeProvider);
        if (requestResult.IsFailure)
        {
            return ApiResult.ToProblem(requestResult.Error);
        }

        var previewResult = await useCase.HandleAsync(requestResult.Value, cancellationToken);
        return previewResult.IsFailure
            ? ApiResult.ToProblem(previewResult.Error)
            : Results.Ok(PurchasePreviewResponse.From(previewResult.Value));
    }
}
