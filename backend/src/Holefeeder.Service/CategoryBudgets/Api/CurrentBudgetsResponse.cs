using Holefeeder.Service.CategoryBudgets.Core;

namespace Holefeeder.Service.CategoryBudgets.Api;

internal sealed record CurrentBudgetsResponse(BudgetPeriodResponse Period, IReadOnlyList<CategoryBudgetResponse> Categories)
{
    public static CurrentBudgetsResponse From(CurrentBudgets budgets) =>
        new(
            new BudgetPeriodResponse(budgets.Period.Start, budgets.Period.End, budgets.Period.DaysLeft),
            budgets.Categories.Select(CategoryBudgetResponse.From).ToList());
}

internal sealed record BudgetPeriodResponse(DateOnly Start, DateOnly End, int DaysLeft);
