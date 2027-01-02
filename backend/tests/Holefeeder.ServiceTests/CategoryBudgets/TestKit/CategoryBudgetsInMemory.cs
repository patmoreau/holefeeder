using DrifterApps.Seeds.FluentResult;

using Holefeeder.Service.CategoryBudgets.Core;
using Holefeeder.Service.Shared.Core;
using Holefeeder.Service.Support.Core;

namespace Holefeeder.ServiceTests.CategoryBudgets.TestKit;

internal sealed class CategoryBudgetsInMemory : ICategoryBudgets
{
    private readonly List<BudgetedCategory> _categories = [];
    private readonly List<CategorySchedule> _bills = [];
    private readonly List<(Id CategoryId, DateOnly Date, decimal Amount)> _purchases = [];
    private PeriodSettings? _settings;
    private ResultError? _failure;

    public Task<Result<PeriodSettings>> GetPeriodSettingsAsync(User user, DateOnly today, CancellationToken cancellationToken) =>
        Task.FromResult<Result<PeriodSettings>>(_failure is not null ? _failure : _settings ?? PeriodSettings.Default(today));

    public Task<Result<IReadOnlyList<BudgetedCategory>>> GetBudgetedCategoriesAsync(User user, Period period, CancellationToken cancellationToken) =>
        Task.FromResult<Result<IReadOnlyList<BudgetedCategory>>>(_categories.Select(category => category with { Spent = SpentOn(category, period) }).ToList());

    public Task<Result<IReadOnlyList<CategorySchedule>>> GetBillsAsync(User user, CancellationToken cancellationToken) =>
        Task.FromResult<Result<IReadOnlyList<CategorySchedule>>>(_bills);

    public void Use(PeriodSettings settings) => _settings = settings;

    public Id Add(string name, decimal budget, string color = "#5856D6")
    {
        var category = new BudgetedCategory(AnId(), name, color, budget, 0m);
        _categories.Add(category);
        return category.Id;
    }

    public void Spend(Id categoryId, DateOnly date, decimal amount) => _purchases.Add((categoryId, date, amount));

    public void AddBill(Id categoryId, DateOnly date, decimal amount, DateOnly? paidOn = null) =>
        _bills.Add(new CategorySchedule(
            categoryId, new CashflowSchedule(AnId(), date, IntervalType.Monthly, 1, amount, CategoryType.Expense, paidOn, paidOn)));

    public void FailWith(ResultError error) => _failure = error;

    private decimal SpentOn(BudgetedCategory category, Period period) =>
        _purchases
            .Where(purchase => purchase.CategoryId == category.Id && purchase.Date >= period.Start && purchase.Date <= period.End)
            .Sum(purchase => purchase.Amount);
}
