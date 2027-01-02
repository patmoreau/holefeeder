using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.CategoryBudgets.Core;

internal sealed record BudgetedCategory(Id Id, string Name, string Color, decimal Budget, decimal Spent);
