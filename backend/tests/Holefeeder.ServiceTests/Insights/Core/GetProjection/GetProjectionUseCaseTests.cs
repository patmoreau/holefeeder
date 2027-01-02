using System.Globalization;

using DrifterApps.Seeds.FluentResult;

using Holefeeder.Service.Insights.Core;
using Holefeeder.Service.Insights.Core.GetProjection;
using Holefeeder.Service.Shared.Core;
using Holefeeder.ServiceTests.Insights.TestKit;

namespace Holefeeder.ServiceTests.Insights.Core.GetProjection;

public class GetProjectionUseCaseTests
{
    private static readonly DateOnly Today = new(2026, 11, 15);

    private readonly InsightsInMemory _insights = new();
    private readonly GetProjectionUseCase _useCase;

    public GetProjectionUseCaseTests()
    {
        _useCase = new GetProjectionUseCase(_insights);
        _insights.Use(PeriodSettings.Valid(new DateOnly(2026, 1, 1), IntervalType.Monthly, 1));
    }

    [Fact]
    public async Task HandleAsync_ProjectsTheBudgetOfEachCategory()
    {
        Expense("Food", 450.50m);
        Expense("Restaurants", 250m);

        (await ProjectedSpendingAsync()).Should().Equal(700.50m, 700.50m, 700.50m);
    }

    [Theory]
    [InlineData(8000, 25000)]
    [InlineData(25000, 25000)]
    [InlineData(25001, 25001)]
    public async Task HandleAsync_CountsTheBillsInsideTheBudget(int billCents, int expectedCents)
    {
        _insights.Schedule(Expense("Restaurants", 250m), new DateOnly(2026, 11, 20), billCents / 100m);

        (await ProjectedSpendingAsync()).Should().AllBeEquivalentTo(expectedCents / 100m);
    }

    [Fact]
    public async Task HandleAsync_ProjectsTheBillsAlone_WhenTheCategoryHasNoBudget()
    {
        _insights.Schedule(Expense("Housing"), new DateOnly(2026, 11, 20), 1450m);
        Expense("Gifts");

        (await ProjectedSpendingAsync()).Should().Equal(1450m, 1450m, 1450m);
    }

    [Fact]
    public async Task HandleAsync_RaisesOnlyThePeriodOfAYearlyBill()
    {
        _insights.Schedule(Expense("Insurance", 100m), new DateOnly(2025, 12, 10), 1200m, IntervalType.Yearly, paidOn: new DateOnly(2025, 12, 10));

        (await ProjectedSpendingAsync()).Should().Equal(100m, 1200m, 100m);
    }

    [Fact]
    public async Task HandleAsync_DoesNotLetACategoryUnderItsBudgetPayForAnother()
    {
        _insights.Schedule(Expense("Housing", 1000m), new DateOnly(2026, 11, 20), 1450m);
        Expense("Food", 500m);

        (await ProjectedSpendingAsync()).Should().AllBeEquivalentTo(1950m);
    }

    [Fact]
    public async Task HandleAsync_ProjectsTheRecurringIncome_WhateverItsBudget()
    {
        _insights.Schedule(Income("Salary", 9000m), new DateOnly(2026, 11, 19), 1500m, IntervalType.Weekly, 2);

        (await ProjectedIncomeAsync()).Should().Equal(1500m, 4500m, 3000m);
    }

    [Theory]
    [InlineData("2026-11-30", 75, 0, 0)]
    [InlineData("2026-12-01", 0, 75, 0)]
    [InlineData("2026-12-31", 0, 75, 0)]
    [InlineData("2027-01-31", 0, 0, 75)]
    [InlineData("2027-02-01", 0, 0, 0)]
    public async Task HandleAsync_PutsAOneTimeBillInItsPeriod(string date, int november, int december, int january)
    {
        _insights.Schedule(Expense("Car"), Day(date), 75m, IntervalType.OneTime);

        (await ProjectedSpendingAsync()).Should().Equal(november, december, january);
    }

    [Fact]
    public async Task HandleAsync_CountsOverdueBillsInTheCurrentPeriodOnly()
    {
        _insights.Schedule(Expense("Phone"), new DateOnly(2026, 10, 20), 60m);

        (await ProjectedSpendingAsync()).Should().Equal(120m, 60m, 60m);
    }

    [Fact]
    public async Task HandleAsync_CountsABillOnce_WhenItIsPaid()
    {
        var housing = Expense("Housing");
        _insights.Schedule(housing, new DateOnly(2026, 11, 1), 1450m, paidOn: new DateOnly(2026, 11, 1));
        _insights.Spend(housing, new DateOnly(2026, 11, 1), 1450m);

        (await ProjectedSpendingAsync()).Should().Equal(1450m, 1450m, 1450m);
    }

    [Theory]
    [InlineData(100, 250)]
    [InlineData(170, 250)]
    [InlineData(200, 280)]
    public async Task HandleAsync_AddsWhatIsSpentToTheBillsOfTheCurrentPeriod(int spent, int expected)
    {
        var restaurants = Expense("Restaurants", 250m);
        _insights.Spend(restaurants, new DateOnly(2026, 11, 3), spent);
        _insights.Schedule(restaurants, new DateOnly(2026, 11, 20), 80m);

        (await ProjectedSpendingAsync()).Should().Equal(expected, 250m, 250m);
    }

    [Fact]
    public async Task HandleAsync_AddsWhatIsReceivedToTheIncomeStillDue()
    {
        var salary = Income("Salary");
        _insights.Earn(salary, new DateOnly(2026, 11, 1), 2100m);
        _insights.Schedule(salary, new DateOnly(2026, 11, 1), 2000m, paidOn: new DateOnly(2026, 11, 1));
        _insights.Schedule(Income("Rent"), new DateOnly(2026, 11, 28), 600m);

        (await ProjectedIncomeAsync()).Should().Equal(2700m, 2600m, 2600m);
    }

    [Fact]
    public async Task HandleAsync_IgnoresThePast()
    {
        _insights.Spend(Expense("Food"), new DateOnly(2026, 10, 31), 999m);
        _insights.Earn(Income("Salary"), new DateOnly(2026, 10, 31), 999m);

        var result = await ProjectionAsync();

        result.Value.Should().BeEquivalentTo(new { TotalIncome = 0m, TotalSpending = 0m, TotalNet = 0m });
    }

    [Fact]
    public async Task HandleAsync_ProjectsFromTheCurrentPeriodOn_AndTotalsThePeriods()
    {
        _insights.Schedule(Income("Salary"), new DateOnly(2026, 11, 20), 1000m);
        var insurance = Expense("Insurance", 100.10m);
        _insights.Schedule(insurance, new DateOnly(2026, 12, 5), 1200m, IntervalType.OneTime);

        var result = await ProjectionAsync();

        result.Value.Series.Should().Equal(
            new PeriodFlow(MonthOf(2026, 11), 1000m, 100.10m, 899.90m),
            new PeriodFlow(MonthOf(2026, 12), 1000m, 1200m, -200m),
            new PeriodFlow(MonthOf(2027, 1), 1000m, 100.10m, 899.90m));
        result.Value.Should().BeEquivalentTo(new { TotalIncome = 3000m, TotalSpending = 1400.20m, TotalNet = 1599.80m });
    }

    [Theory]
    [InlineData(3)]
    [InlineData(6)]
    [InlineData(12)]
    public async Task HandleAsync_ProjectsAsManyPeriodsAsAsked(int periods)
    {
        Expense("Food", 100m);

        var result = await ProjectionAsync(periods);

        result.Value.Series.Should().HaveCount(periods);
        result.Value.TotalSpending.Should().Be(100m * periods);
    }

    [Fact]
    public async Task HandleAsync_ListsTheCompletedPeriodsOldestFirst()
    {
        var salary = Income("Salary");
        var food = Expense("Food", 300m);
        _insights.Earn(salary, new DateOnly(2026, 7, 31), 5000m);
        _insights.Earn(salary, new DateOnly(2026, 8, 1), 100m);
        _insights.Spend(food, new DateOnly(2026, 10, 31), 40m);
        _insights.Spend(food, new DateOnly(2026, 11, 1), 999m);

        var result = await ProjectionAsync();

        result.Value.History.Should().Equal(
            new PeriodFlow(MonthOf(2026, 8), 100m, 0m, 100m),
            new PeriodFlow(MonthOf(2026, 9), 0m, 0m, 0m),
            new PeriodFlow(MonthOf(2026, 10), 0m, 40m, -40m));
    }

    [Fact]
    public async Task HandleAsync_ListsTheHistoryFromTheFirstActivePeriod()
    {
        _insights.Earn(Income("Salary"), new DateOnly(2026, 9, 10), 100m);

        var result = await ProjectionAsync(6);

        result.Value.History.Select(flow => flow.Period).Should().Equal(MonthOf(2026, 9), MonthOf(2026, 10));
    }

    [Fact]
    public async Task HandleAsync_HasAPlan_WithABudgetAlone()
    {
        Expense("Food", 0.01m);

        (await ProjectionAsync()).Value.HasPlan.Should().BeTrue();
    }

    [Theory]
    [InlineData("2027-01-31", true)]
    [InlineData("2027-02-01", false)]
    public async Task HandleAsync_HasAPlan_WithARecurringFlowDueInTheProjectedPeriods(string date, bool expected)
    {
        _insights.Schedule(Income("Bonus"), Day(date), 500m, IntervalType.OneTime);

        (await ProjectionAsync()).Value.HasPlan.Should().Be(expected);
    }

    [Fact]
    public async Task HandleAsync_HasNoPlan_WithPastAndCurrentTransactionsAlone()
    {
        _insights.Spend(Expense("Food"), new DateOnly(2026, 10, 2), 80m);
        _insights.Earn(Income("Salary", 3000m), new DateOnly(2026, 11, 2), 3000m);

        (await ProjectionAsync()).Value.HasPlan.Should().BeFalse();
    }

    [Theory]
    [InlineData("weekly", 2, "2026-11-08", "2026-11-21", "2026-11-22", "2026-12-05")]
    [InlineData("yearly", 1, "2026-01-04", "2027-01-03", "2027-01-04", "2028-01-03")]
    public async Task HandleAsync_FollowsTheUsersPeriods(
        string intervalType, int frequency, string currentStart, string currentEnd, string nextStart, string nextEnd)
    {
        _insights.Use(PeriodSettings.Valid(new DateOnly(2026, 1, 4), IntervalType.Valid(intervalType), frequency));
        _insights.Schedule(Expense("Car"), Day(nextEnd), 30m, IntervalType.OneTime);

        var result = await ProjectionAsync();

        result.Value.Series.Take(2).Should().Equal(
            new PeriodFlow(new Period(Day(currentStart), Day(currentEnd)), 0m, 0m, 0m),
            new PeriodFlow(new Period(Day(nextStart), Day(nextEnd)), 0m, 30m, -30m));
    }

    [Fact]
    public async Task HandleAsync_StepsOneDayAtATime_WhenTheBudgetIsOneTime()
    {
        _insights.Use(PeriodSettings.Valid(new DateOnly(2026, 11, 10), IntervalType.OneTime, 1));

        var result = await ProjectionAsync();

        result.Value.Series.Select(flow => flow.Period.Start).Should().Equal(
            new DateOnly(2026, 11, 10), new DateOnly(2026, 11, 11), new DateOnly(2026, 11, 12));
    }

    [Fact]
    public async Task HandleAsync_DescribesEveryOfferedRange()
    {
        var result = await ProjectionAsync();

        result.Value.Ranges.Should().Equal(
            new RangeOption(3, new RangeSpan(RangeUnit.Month, 3)),
            new RangeOption(6, new RangeSpan(RangeUnit.Month, 6)),
            new RangeOption(12, new RangeSpan(RangeUnit.Year, 1)));
    }

    [Fact]
    public async Task HandleAsync_ReturnsTheFailure_WhenInsightsCannotBeRead()
    {
        var failure = new ResultError("insights-unavailable");
        _insights.FailWith(failure);

        var result = await ProjectionAsync();

        result.Should().BeFailure().And.WithError(failure);
    }

    private static DateOnly Day(string value) => DateOnly.Parse(value, CultureInfo.InvariantCulture);

    private static Period MonthOf(int year, int month) =>
        new(new DateOnly(year, month, 1), new DateOnly(year, month, 1).AddMonths(1).AddDays(-1));

    private InsightCategory Expense(string name, decimal budget = 0m) => _insights.Add(CategoryType.Expense, name, budget);

    private InsightCategory Income(string name, decimal budget = 0m) => _insights.Add(CategoryType.Gain, name, budget);

    private async Task<IEnumerable<decimal>> ProjectedSpendingAsync() => (await ProjectionAsync()).Value.Series.Select(flow => flow.Spending);

    private async Task<IEnumerable<decimal>> ProjectedIncomeAsync() => (await ProjectionAsync()).Value.Series.Select(flow => flow.Income);

    private Task<Result<Projection>> ProjectionAsync(int periods = 3) =>
        _useCase.HandleAsync(new GetProjectionRequest(AUser(), Today, PeriodCount.Valid(periods)), CancellationToken.None);
}
