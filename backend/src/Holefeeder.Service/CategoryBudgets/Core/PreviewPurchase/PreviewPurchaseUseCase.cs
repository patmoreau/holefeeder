using DrifterApps.Seeds.FluentResult;

namespace Holefeeder.Service.CategoryBudgets.Core.PreviewPurchase;

internal sealed class PreviewPurchaseUseCase(ICategoryBudgets categoryBudgets)
{
    public async Task<Result<PurchasePreview>> HandleAsync(PreviewPurchaseRequest request, CancellationToken cancellationToken)
    {
        var budgetsResult = await categoryBudgets.GetCurrentAsync(request.User, request.Today, cancellationToken);
        if (budgetsResult.IsFailure)
        {
            return budgetsResult.Error;
        }

        var budget = budgetsResult.Value.Categories.FirstOrDefault(category => category.CategoryId == request.CategoryId);
        return budget is null || !budgetsResult.Value.Period.Contains(request.Date)
            ? PurchasePreview.NotTracked
            : PurchasePreview.Of(budget, request.Amount.Value);
    }
}
