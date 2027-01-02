using Holefeeder.Service.CategoryBudgets.Core;
using Holefeeder.Service.CategoryBudgets.Persistence;
using Holefeeder.Service.Shared.Core;
using Holefeeder.ServiceTests.TestKit;
using Holefeeder.ServiceTests.TestKit.Persistence;

namespace Holefeeder.ServiceTests.CategoryBudgets.Persistence;

[Collection(DatabaseTestMarker.Name)]
public class CategoryBudgetsInDatabaseTests(DatabaseForTest database, ITestOutputHelper testOutputHelper)
{
    private static readonly Period January = new(new DateOnly(2027, 1, 1), new DateOnly(2027, 1, 31));

    private readonly CategoryBudgetsInDatabase _repository =
        new(database.DataSource, new LoggerForTest<CategoryBudgetsInDatabase>(testOutputHelper));

    [Fact]
    public async Task GetBudgetedCategoriesAsync_SumsTheSpendingOfThePeriod()
    {
        var user = await AUser().SavedInDbAsync(database);
        var budget = new BudgetForTest(user, database);
        var food = await budget.ACategoryAsync(CategoryType.Expense, name: "Food", color: "#34C759", budget: 650m);
        var gifts = await budget.ACategoryAsync(CategoryType.Expense, name: "Gifts", color: "#FF2D55", budget: 0.01m);
        await budget.ATransactionAsync(food, January.Start.AddDays(-1), 1m);
        await budget.ATransactionAsync(food, January.Start, 2.25m);
        await budget.ATransactionAsync(food, January.End, 4.5m);
        await budget.ATransactionAsync(food, January.End.AddDays(1), 8m);

        var result = await _repository.GetBudgetedCategoriesAsync(user, January, CancellationToken.None);

        result.Should().BeSuccessful();
        result.Value.Should().BeEquivalentTo([
            new BudgetedCategory(Id.Valid(food), "Food", "#34C759", 650m, 6.75m),
            new BudgetedCategory(Id.Valid(gifts), "Gifts", "#FF2D55", 0.01m, 0m)
        ]);
    }

    [Fact]
    public async Task GetBudgetedCategoriesAsync_LeavesOutWhatHasNoBudgetToTrack()
    {
        var user = await AUser().SavedInDbAsync(database);
        var budget = new BudgetForTest(user, database);
        var otherBudget = new BudgetForTest(await AUser().SavedInDbAsync(database), database);
        await budget.ACategoryAsync(CategoryType.Expense, budget: 0m);
        await budget.ACategoryAsync(CategoryType.Gain, budget: 100m);
        await budget.ACategoryAsync(CategoryType.Expense, budget: 100m, system: true);
        await otherBudget.ACategoryAsync(CategoryType.Expense, budget: 100m);

        var result = await _repository.GetBudgetedCategoriesAsync(user, January, CancellationToken.None);

        result.Should().BeSuccessful();
        result.Value.Should().BeEmpty();
    }

    [Fact]
    public async Task GetBillsAsync_ReturnsTheActiveBillsWithTheirLastPayment()
    {
        var user = await AUser().SavedInDbAsync(database);
        var budget = new BudgetForTest(user, database);
        var otherBudget = new BudgetForTest(await AUser().SavedInDbAsync(database), database);
        var housing = await budget.ACategoryAsync(CategoryType.Expense);
        var salary = await budget.ACategoryAsync(CategoryType.Gain);
        var account = Id.Valid(await budget.TheAccountAsync());
        var rent = await budget.ACashflowAsync(housing, new DateOnly(2026, 12, 1), IntervalType.Monthly, 1, 1450m);
        await budget.APaymentAsync(rent, housing, new DateOnly(2027, 1, 3), new DateOnly(2027, 1, 1), 1450m);
        await budget.ACashflowAsync(housing, new DateOnly(2027, 1, 20), IntervalType.OneTime, 1, 65m);
        await budget.ACashflowAsync(housing, January.Start, IntervalType.Monthly, 1, 12m, inactive: true);
        await budget.ACashflowAsync(salary, January.Start, IntervalType.Monthly, 1, 3000m);
        await otherBudget.ACashflowAsync(await otherBudget.ACategoryAsync(CategoryType.Expense), January.Start, IntervalType.Monthly, 1, 99m);

        var result = await _repository.GetBillsAsync(user, CancellationToken.None);

        result.Should().BeSuccessful();
        result.Value.Should().BeEquivalentTo([
            new CategorySchedule(Id.Valid(housing), new CashflowSchedule(
                account, new DateOnly(2026, 12, 1), IntervalType.Monthly, 1, 1450m, CategoryType.Expense,
                new DateOnly(2027, 1, 3), new DateOnly(2027, 1, 1))),
            new CategorySchedule(Id.Valid(housing), new CashflowSchedule(
                account, new DateOnly(2027, 1, 20), IntervalType.OneTime, 1, 65m, CategoryType.Expense, null, null))
        ]);
    }

    [Fact]
    public async Task GetPeriodSettingsAsync_ReturnsTheSavedSettings()
    {
        var user = await AUser().SavedInDbAsync(database);
        await new BudgetForTest(user, database).SettingsAsync("""{"effectiveDate":"2026-01-09","intervalType":"weekly","frequency":2}""");

        var result = await _repository.GetPeriodSettingsAsync(user, January.Start, CancellationToken.None);

        result.Should().BeSuccessful();
        result.Value.Should().Be(PeriodSettings.Valid(new DateOnly(2026, 1, 9), IntervalType.Weekly, 2));
    }

    [Fact]
    public async Task GetPeriodSettingsAsync_DefaultsToMonthlyFromToday_WhenNothingIsSaved()
    {
        var result = await _repository.GetPeriodSettingsAsync(AUser(), January.Start, CancellationToken.None);

        result.Should().BeSuccessful();
        result.Value.Should().Be(PeriodSettings.Default(January.Start));
    }

    [Fact]
    public async Task EveryRead_Fails_WhenDatabaseIsUnreachable()
    {
        var repository = new CategoryBudgetsInDatabase(
            database.BadDataSource, new LoggerForTest<CategoryBudgetsInDatabase>(testOutputHelper));

        (await repository.GetPeriodSettingsAsync(AUser(), January.Start, CancellationToken.None))
            .Should().BeFailure().And.WithError(CategoryBudgetsErrors.ReadFailed);
        (await repository.GetBudgetedCategoriesAsync(AUser(), January, CancellationToken.None))
            .Should().BeFailure().And.WithError(CategoryBudgetsErrors.ReadFailed);
        (await repository.GetBillsAsync(AUser(), CancellationToken.None))
            .Should().BeFailure().And.WithError(CategoryBudgetsErrors.ReadFailed);
    }
}
