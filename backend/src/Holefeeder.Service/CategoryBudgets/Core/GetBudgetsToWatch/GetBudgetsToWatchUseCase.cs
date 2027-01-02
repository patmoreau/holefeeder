using DrifterApps.Seeds.FluentResult;

namespace Holefeeder.Service.CategoryBudgets.Core.GetBudgetsToWatch;

internal sealed class GetBudgetsToWatchUseCase(ICategoryBudgets categoryBudgets)
{
    private const int Shown = 3;

    public async Task<Result<CurrentBudgets>> HandleAsync(GetBudgetsToWatchRequest request, CancellationToken cancellationToken)
    {
        var budgetsResult = await categoryBudgets.GetCurrentAsync(request.User, request.Today, cancellationToken);
        if (budgetsResult.IsFailure)
        {
            return budgetsResult.Error;
        }

        var budgets = budgetsResult.Value;
        return budgets with { Categories = budgets.Categories.Where(budget => budget.NeedsAttention).Take(Shown).ToList() };
    }
}
