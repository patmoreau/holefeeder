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
    public async Task HandleAsync_ProjectsTheAverageOfAsManyCompletedPeriodsAsProjected()
    {
        Earn(new DateOnly(2026, 7, 31), 90000m);
        Earn(new DateOnly(2026, 8, 1), 3000m);
        Spend(new DateOnly(2026, 8, 20), 2500m);
        Earn(new DateOnly(2026, 9, 1), 3300m);
        Spend(new DateOnly(2026, 9, 5), 2000m);
        Earn(new DateOnly(2026, 10, 1), 3600m);
        Spend(new DateOnly(2026, 10, 31), 1800m);

        var result = await ProjectionAsync(ProjectionBaseline.Average, 3);

        result.Value.Should().BeEquivalentTo(new
        {
            BaselinePeriods = 3,
            Income = 3300m,
            Spending = 2100m,
            Net = 1200m,
            TotalIncome = 9900m,
            TotalSpending = 6300m,
            TotalNet = 3600m
        });
    }

    [Fact]
    public async Task HandleAsync_ProjectsTheLastCompletedPeriod()
    {
        Earn(new DateOnly(2026, 9, 1), 9000m);
        Earn(new DateOnly(2026, 10, 1), 3900m);
        Spend(new DateOnly(2026, 10, 31), 4420m);

        var result = await ProjectionAsync(ProjectionBaseline.LastPeriod);

        result.Value.Should().BeEquivalentTo(new
        {
            BaselinePeriods = 1,
            LastCompletedPeriod = new Period(new DateOnly(2026, 10, 1), new DateOnly(2026, 10, 31)),
            Income = 3900m,
            Spending = 4420m,
            Net = -520m,
            TotalIncome = 23400m,
            TotalSpending = 26520m,
            TotalNet = -3120m
        });
    }

    [Fact]
    public async Task HandleAsync_RepeatsTheBaselineFromTheCurrentPeriodOn()
    {
        Earn(new DateOnly(2026, 10, 1), 1000m);
        Spend(new DateOnly(2026, 10, 2), 400.10m);
        Spend(new DateOnly(2026, 11, 2), 50m);

        var result = await ProjectionAsync(ProjectionBaseline.LastPeriod, 3);

        result.Value.Series.Should().Equal(
            new PeriodFlow(new Period(new DateOnly(2026, 11, 1), new DateOnly(2026, 11, 30)), 1000m, 400.10m, 599.90m),
            new PeriodFlow(new Period(new DateOnly(2026, 12, 1), new DateOnly(2026, 12, 31)), 1000m, 400.10m, 599.90m),
            new PeriodFlow(new Period(new DateOnly(2027, 1, 1), new DateOnly(2027, 1, 31)), 1000m, 400.10m, 599.90m));
    }

    [Theory]
    [InlineData("average")]
    [InlineData("lastPeriod")]
    public async Task HandleAsync_ListsTheCompletedPeriodsOldestFirst_WhateverTheBaseline(string baseline)
    {
        Earn(new DateOnly(2026, 7, 31), 5000m);
        Earn(new DateOnly(2026, 8, 1), 100m);
        Spend(new DateOnly(2026, 10, 31), 40m);
        Spend(new DateOnly(2026, 11, 1), 999m);

        var result = await ProjectionAsync(ProjectionBaseline.Create(baseline).Value, 3);

        result.Value.History.Should().Equal(
            new PeriodFlow(new Period(new DateOnly(2026, 8, 1), new DateOnly(2026, 8, 31)), 100m, 0m, 100m),
            new PeriodFlow(new Period(new DateOnly(2026, 9, 1), new DateOnly(2026, 9, 30)), 0m, 0m, 0m),
            new PeriodFlow(new Period(new DateOnly(2026, 10, 1), new DateOnly(2026, 10, 31)), 0m, 40m, -40m));
    }

    [Fact]
    public async Task HandleAsync_ListsTheHistoryFromTheFirstActivePeriod()
    {
        Earn(new DateOnly(2026, 9, 10), 100m);

        var result = await ProjectionAsync(ProjectionBaseline.Average);

        result.Value.History.Select(flow => flow.Period.Start).Should().Equal(new DateOnly(2026, 9, 1), new DateOnly(2026, 10, 1));
    }

    [Theory]
    [InlineData(3)]
    [InlineData(6)]
    [InlineData(12)]
    public async Task HandleAsync_ProjectsAsManyPeriodsAsAsked(int periods)
    {
        Earn(new DateOnly(2026, 10, 1), 100m);

        var result = await ProjectionAsync(ProjectionBaseline.LastPeriod, periods);

        result.Value.Series.Should().HaveCount(periods);
        result.Value.TotalIncome.Should().Be(100m * periods);
    }

    [Fact]
    public async Task HandleAsync_AveragesFromTheFirstActivePeriod_WhenTheHistoryIsShorter()
    {
        Spend(new DateOnly(2026, 9, 10), 300m);
        Earn(new DateOnly(2026, 10, 1), 1000m);

        var result = await ProjectionAsync(ProjectionBaseline.Average);

        result.Value.Should().BeEquivalentTo(new { BaselinePeriods = 2, Income = 500m, Spending = 150m });
    }

    [Fact]
    public async Task HandleAsync_CountsAnEmptyPeriodAsZero_OnceTheHistoryHasStarted()
    {
        Earn(new DateOnly(2026, 3, 1), 5000m);
        Earn(new DateOnly(2026, 9, 1), 900m);

        var result = await ProjectionAsync(ProjectionBaseline.Average, 3);

        result.Value.Should().BeEquivalentTo(new { BaselinePeriods = 3, Income = 300m, Spending = 0m });
    }

    [Fact]
    public async Task HandleAsync_ProjectsZero_WhenTheLastCompletedPeriodIsEmpty()
    {
        Earn(new DateOnly(2026, 9, 1), 900m);

        var result = await ProjectionAsync(ProjectionBaseline.LastPeriod);

        result.Value.Should().BeEquivalentTo(new { BaselinePeriods = 1, Income = 0m, TotalNet = 0m });
    }

    [Theory]
    [InlineData("average")]
    [InlineData("lastPeriod")]
    public async Task HandleAsync_HasNoBaseline_WhenOnlyTheCurrentAndFuturePeriodsAreActive(string baseline)
    {
        Earn(new DateOnly(2026, 11, 1), 4800m);
        Spend(new DateOnly(2026, 12, 1), 700m);

        var result = await ProjectionAsync(ProjectionBaseline.Create(baseline).Value);

        result.Value.Should().BeEquivalentTo(new { BaselinePeriods = 0, Income = 0m, Spending = 0m, TotalNet = 0m });
    }

    [Fact]
    public async Task HandleAsync_ExcludesTheCurrentAndFuturePeriodsFromTheBaseline()
    {
        Earn(new DateOnly(2026, 10, 1), 1000m);
        Earn(new DateOnly(2026, 11, 1), 9999m);
        Spend(new DateOnly(2026, 12, 1), 9999m);

        var result = await ProjectionAsync(ProjectionBaseline.Average);

        result.Value.Should().BeEquivalentTo(new { BaselinePeriods = 1, Income = 1000m, Spending = 0m });
    }

    [Fact]
    public async Task HandleAsync_MultipliesTheRoundedBaseline()
    {
        Spend(new DateOnly(2026, 8, 1), 100m);
        Spend(new DateOnly(2026, 9, 1), 100m);
        Earn(new DateOnly(2026, 10, 1), 200m);

        var result = await ProjectionAsync(ProjectionBaseline.Average, 3);

        result.Value.Should().BeEquivalentTo(new
        {
            Income = 66.67m,
            Spending = 66.67m,
            TotalIncome = 200.01m,
            TotalSpending = 200.01m,
            TotalNet = 0m
        });
    }

    [Theory]
    [InlineData("weekly", 2, "2026-10-25", "2026-11-07", "2026-11-08", "2026-11-21")]
    [InlineData("yearly", 1, "2025-01-04", "2026-01-03", "2026-01-04", "2027-01-03")]
    public async Task HandleAsync_FollowsTheBudgetsPeriods(
        string intervalType, int frequency, string lastStart, string lastEnd, string currentStart, string currentEnd)
    {
        _insights.Use(PeriodSettings.Valid(new DateOnly(2026, 1, 4), IntervalType.Valid(intervalType), frequency));
        Earn(Day(lastStart), 10m);
        Earn(Day(lastEnd), 20m);

        var result = await ProjectionAsync(ProjectionBaseline.LastPeriod, 3);

        result.Value.Income.Should().Be(30m);
        result.Value.LastCompletedPeriod.Should().Be(new Period(Day(lastStart), Day(lastEnd)));
        result.Value.Series[0].Period.Should().Be(new Period(Day(currentStart), Day(currentEnd)));
    }

    [Fact]
    public async Task HandleAsync_StepsOneDayAtATime_WhenTheBudgetIsOneTime()
    {
        _insights.Use(PeriodSettings.Valid(new DateOnly(2026, 11, 10), IntervalType.OneTime, 1));
        Spend(new DateOnly(2026, 11, 9), 12m);

        var result = await ProjectionAsync(ProjectionBaseline.LastPeriod, 3);

        result.Value.Spending.Should().Be(12m);
        result.Value.Series.Select(flow => flow.Period.Start).Should().Equal(
            new DateOnly(2026, 11, 10), new DateOnly(2026, 11, 11), new DateOnly(2026, 11, 12));
    }

    [Fact]
    public async Task HandleAsync_DescribesEveryOfferedRange()
    {
        var result = await ProjectionAsync(ProjectionBaseline.Average);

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

        var result = await ProjectionAsync(ProjectionBaseline.Average);

        result.Should().BeFailure().And.WithError(failure);
    }

    private static DateOnly Day(string value) => DateOnly.Parse(value, CultureInfo.InvariantCulture);

    private void Earn(DateOnly date, decimal amount) => _insights.Earn(_insights.Add(CategoryType.Gain, $"gain-{date}"), date, amount);

    private void Spend(DateOnly date, decimal amount) => _insights.Spend(_insights.Add(CategoryType.Expense, $"expense-{date}"), date, amount);

    private Task<Result<Projection>> ProjectionAsync(ProjectionBaseline baseline, int periods = 6) =>
        _useCase.HandleAsync(new GetProjectionRequest(AUser(), Today, PeriodCount.Valid(periods), baseline), CancellationToken.None);
}
