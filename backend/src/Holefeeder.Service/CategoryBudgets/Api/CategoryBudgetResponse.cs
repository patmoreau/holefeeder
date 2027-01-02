using System.Text.Json;

using Holefeeder.Service.CategoryBudgets.Core;

namespace Holefeeder.Service.CategoryBudgets.Api;

internal sealed record CategoryBudgetResponse(
    Guid Id,
    string Name,
    string Color,
    decimal Budget,
    decimal Spent,
    decimal Upcoming,
    decimal Used,
    decimal Remaining,
    decimal Excess,
    int UsedPercentage,
    decimal ElapsedPercentage,
    string Status)
{
    public static CategoryBudgetResponse From(CategoryBudget budget) =>
        new(
            budget.CategoryId.Value,
            budget.Name,
            budget.Color,
            budget.Budget,
            budget.Spent,
            budget.Upcoming,
            budget.Used,
            budget.Remaining,
            budget.Excess,
            budget.UsedPercentage,
            Math.Round(budget.ElapsedShare * 100, 2),
            JsonNamingPolicy.CamelCase.ConvertName(budget.Status.ToString()));
}
