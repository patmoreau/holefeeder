using System.Text.Json;

using Holefeeder.Service.CategoryBudgets.Core.PreviewPurchase;

namespace Holefeeder.Service.CategoryBudgets.Api.PreviewPurchase;

internal sealed record PurchasePreviewResponse(string Outcome, CategoryBudgetResponse? Before, CategoryBudgetResponse? After)
{
    public static PurchasePreviewResponse From(PurchasePreview preview) =>
        new(
            JsonNamingPolicy.CamelCase.ConvertName(preview.Outcome.ToString()),
            preview.Before is { } before ? CategoryBudgetResponse.From(before) : null,
            preview.After is { } after ? CategoryBudgetResponse.From(after) : null);
}
