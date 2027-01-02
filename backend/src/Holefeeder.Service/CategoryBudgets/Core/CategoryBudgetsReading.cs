using DrifterApps.Seeds.FluentResult;

using Holefeeder.Service.Shared.Core;
using Holefeeder.Service.Support.Core;

namespace Holefeeder.Service.CategoryBudgets.Core;

internal static class CategoryBudgetsReading
{
    public static async Task<Result<CurrentBudgets>> GetCurrentAsync(
        this ICategoryBudgets categoryBudgets, User user, DateOnly today, CancellationToken cancellationToken)
    {
        var settingsResult = await categoryBudgets.GetPeriodSettingsAsync(user, today, cancellationToken);
        if (settingsResult.IsFailure)
        {
            return settingsResult.Error;
        }

        var period = Period.Containing(today, settingsResult.Value);
        var categoriesResult = await categoryBudgets.GetBudgetedCategoriesAsync(user, period, cancellationToken);
        if (categoriesResult.IsFailure)
        {
            return categoriesResult.Error;
        }

        var billsResult = await categoryBudgets.GetBillsAsync(user, cancellationToken);
        if (billsResult.IsFailure)
        {
            return billsResult.Error;
        }

        var budgetPeriod = BudgetPeriod.Of(period, today);
        var upcoming = billsResult.Value
            .GroupBy(bill => bill.CategoryId)
            .ToDictionary(bills => bills.Key, bills => bills.Sum(bill => bill.Schedule.UpcomingDates(period.End).Count * bill.Schedule.Amount));

        return new CurrentBudgets(
            budgetPeriod,
            categoriesResult.Value
                .Select(category => new CategoryBudget(
                    category.Id, category.Name, category.Color, category.Budget, category.Spent,
                    upcoming.GetValueOrDefault(category.Id), budgetPeriod.ElapsedShare))
                .OrderByDescending(budget => budget.UsedShare)
                .ThenBy(budget => budget.Name, StringComparer.Ordinal)
                .ToList());
    }
}
