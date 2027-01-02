using Holefeeder.Service.CategoryBudgets.Core;

namespace Holefeeder.Service.CategoryBudgets.Persistence;

internal sealed record BudgetedCategoryRow(Guid Id, string Name, string Color, decimal Budget, decimal Spent)
{
    public BudgetedCategory ToBudgetedCategory() => new(Shared.Core.Id.Valid(Id), Name, Color, Budget, Spent);
}
