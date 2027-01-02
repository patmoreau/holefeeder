using DrifterApps.Seeds.FluentResult;

namespace Holefeeder.Service.CategoryBudgets.Core.GetCategoryBudgets;

internal sealed class GetCategoryBudgetsUseCase(ICategoryBudgets categoryBudgets)
{
    public Task<Result<CurrentBudgets>> HandleAsync(GetCategoryBudgetsRequest request, CancellationToken cancellationToken) =>
        categoryBudgets.GetCurrentAsync(request.User, request.Today, cancellationToken);
}
