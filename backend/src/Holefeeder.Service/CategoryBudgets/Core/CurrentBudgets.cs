namespace Holefeeder.Service.CategoryBudgets.Core;

internal sealed record CurrentBudgets(BudgetPeriod Period, IReadOnlyList<CategoryBudget> Categories);
