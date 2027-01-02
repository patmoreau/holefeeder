using DrifterApps.Seeds.FluentResult;

using Holefeeder.Service.CategoryBudgets.Core;
using Holefeeder.Service.CategoryBudgets.Core.GetCategoryBudgets;
using Holefeeder.Service.Shared.Core;
using Holefeeder.ServiceTests.CategoryBudgets.TestKit;

namespace Holefeeder.ServiceTests.CategoryBudgets.Core.GetCategoryBudgets;

public class GetCategoryBudgetsUseCaseTests
{
    private static readonly DateOnly Today = new(2027, 1, 18);
    private static readonly DateOnly LastDay = new(2027, 1, 31);

    private readonly CategoryBudgetsInMemory _categoryBudgets = new();
    private readonly GetCategoryBudgetsUseCase _useCase;

    public GetCategoryBudgetsUseCaseTests()
    {
        _useCase = new GetCategoryBudgetsUseCase(_categoryBudgets);
        _categoryBudgets.Use(PeriodSettings.Valid(new DateOnly(2026, 1, 1), IntervalType.Monthly, 1));
    }

    [Theory]
    [InlineData("2027-01-01", 30, 1)]
    [InlineData("2027-01-18", 13, 18)]
    [InlineData("2027-01-31", 0, 31)]
    public async Task HandleAsync_TellsHowFarThePeriodIs(string today, int daysLeft, int daysElapsed)
    {
        var result = await BudgetsAsync(DateOnly.Parse(today, System.Globalization.CultureInfo.InvariantCulture));

        result.Value.Period.Should().Be(new BudgetPeriod(new DateOnly(2027, 1, 1), LastDay, daysElapsed / 31m, daysLeft));
    }

    [Theory]
    [InlineData(0, 0, "OnTrack", 25000, 0, 0)]
    [InlineData(19999, 0, "OnTrack", 5001, 0, 79)]
    [InlineData(20000, 0, "Watch", 5000, 0, 80)]
    [InlineData(14800, 8000, "Watch", 2200, 0, 91)]
    [InlineData(24999, 0, "Watch", 1, 0, 99)]
    [InlineData(25000, 0, "Used", 0, 0, 100)]
    [InlineData(20000, 5000, "Used", 0, 0, 100)]
    [InlineData(20000, 5001, "OverExpected", 0, 1, 101)]
    [InlineData(25001, 0, "Over", 0, 1, 101)]
    [InlineData(29000, 1000, "Over", 0, 5000, 120)]
    public async Task HandleAsync_ComparesTheSpendingAndTheUpcomingBillsWithTheBudget(
        int spentCents, int upcomingCents, string status, int remainingCents, int excessCents, int percentage)
    {
        var (spent, upcoming) = (spentCents / 100m, upcomingCents / 100m);
        var restaurants = _categoryBudgets.Add("Restaurants", 250m);
        _categoryBudgets.Spend(restaurants, Today, spent);
        _categoryBudgets.AddBill(restaurants, LastDay, upcoming);

        var result = await BudgetsAsync();

        result.Value.Categories.Should().ContainSingle().Which.Should().BeEquivalentTo(new
        {
            CategoryId = restaurants,
            Name = "Restaurants",
            Budget = 250m,
            Spent = spent,
            Upcoming = upcoming,
            Used = spent + upcoming,
            Remaining = remainingCents / 100m,
            Excess = excessCents / 100m,
            UsedPercentage = percentage,
            Status = Enum.Parse<BudgetStatus>(status)
        });
    }

    [Theory]
    [InlineData("2027-01-25", "Watch")]
    [InlineData("2027-01-31", "OnTrack")]
    public async Task HandleAsync_WarnsOnlyWhenTheSpendingIsFasterThanThePeriod(string today, string status)
    {
        _categoryBudgets.Spend(_categoryBudgets.Add("Restaurants", 100m), new DateOnly(2027, 1, 2), 90m);

        var result = await BudgetsAsync(DateOnly.Parse(today, System.Globalization.CultureInfo.InvariantCulture));

        result.Value.Categories.Single().Status.Should().Be(Enum.Parse<BudgetStatus>(status));
    }

    [Fact]
    public async Task HandleAsync_CountsOverdueBillsButNeitherPaidOnesNorThoseOfTheNextPeriod()
    {
        var housing = _categoryBudgets.Add("Housing", 1000m);
        _categoryBudgets.AddBill(housing, new DateOnly(2027, 1, 5), 100m);
        _categoryBudgets.AddBill(housing, new DateOnly(2027, 1, 6), 30m, paidOn: new DateOnly(2027, 1, 6));
        _categoryBudgets.AddBill(housing, new DateOnly(2027, 2, 1), 500m);

        var result = await BudgetsAsync();

        result.Value.Categories.Single().Upcoming.Should().Be(100m);
    }

    [Fact]
    public async Task HandleAsync_LeavesOutTheSpendingOfOtherPeriods()
    {
        var housing = _categoryBudgets.Add("Housing", 1000m);
        _categoryBudgets.Spend(housing, new DateOnly(2026, 12, 31), 1m);
        _categoryBudgets.Spend(housing, new DateOnly(2027, 1, 1), 2m);
        _categoryBudgets.Spend(housing, LastDay, 4m);
        _categoryBudgets.Spend(housing, new DateOnly(2027, 2, 1), 8m);

        var result = await BudgetsAsync();

        result.Value.Categories.Single().Spent.Should().Be(6m);
    }

    [Fact]
    public async Task HandleAsync_ListsTheMostUsedFirst()
    {
        _categoryBudgets.Spend(_categoryBudgets.Add("Groceries", 1000m), Today, 500m);
        _categoryBudgets.Spend(_categoryBudgets.Add("Leisure", 100m), Today, 140m);
        _categoryBudgets.Add("Gifts", 50m);

        var result = await BudgetsAsync();

        result.Value.Categories.Select(budget => budget.Name).Should().Equal("Leisure", "Groceries", "Gifts");
    }

    [Fact]
    public async Task HandleAsync_Fails_WhenTheDataCannotBeRead()
    {
        var error = new ResultError("a-failure", "It failed.");
        _categoryBudgets.FailWith(error);

        var result = await BudgetsAsync();

        result.Should().BeFailure().And.WithError(error);
    }

    private Task<Result<CurrentBudgets>> BudgetsAsync(DateOnly? today = null) =>
        _useCase.HandleAsync(new GetCategoryBudgetsRequest(AUser(), today ?? Today), CancellationToken.None);
}
