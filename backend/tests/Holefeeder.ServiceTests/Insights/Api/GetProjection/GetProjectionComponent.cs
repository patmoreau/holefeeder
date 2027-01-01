using System.Net;
using System.Net.Http.Json;

using DrifterApps.Seeds.FluentScenario;

using Holefeeder.Service.Shared.Core;
using Holefeeder.Service.Support.Core;
using Holefeeder.ServiceTests.TestKit;
using Holefeeder.ServiceTests.TestKit.Api;
using Holefeeder.ServiceTests.TestKit.Persistence;

namespace Holefeeder.ServiceTests.Insights.Api.GetProjection;

[Collection(ComponentTestMarker.Name)]
public class GetProjectionComponent(ServerForTest server, ITestOutputHelper testOutputHelper)
{
    private readonly ScenarioOutput _scenarioOutput = new(testOutputHelper);

    private User _user = null!;

    [Fact]
    public Task WhenProjectingTheAverage() =>
        ScenarioRunner.Create("Projecting the average of the last periods", _scenarioOutput)
            .Given("a registered user with monthly settings", ARegisteredUserWithMonthlySettings)
            .And("the user earned and spent over the last three completed months", TheUserEarnedAndSpent)
            .And("another user earned and spent too", AnotherUserEarnedAndSpent)
            .When("the user gets the projection of three periods", () => GettingTheProjection("periods=3"))
            .Then<HttpResponseMessage>("the average is projected from the current period on", TheAverageIsProjected)
            .PlayAsync();

    [Fact]
    public Task WhenProjectingTheLastPeriod() =>
        ScenarioRunner.Create("Projecting the last completed period", _scenarioOutput)
            .Given("a registered user with monthly settings", ARegisteredUserWithMonthlySettings)
            .And("the user earned and spent over the last three completed months", TheUserEarnedAndSpent)
            .When("the user gets the projection of the last period", () => GettingTheProjection("periods=3&baseline=lastPeriod"))
            .Then<HttpResponseMessage>("the last completed month is projected", TheLastCompletedMonthIsProjected)
            .PlayAsync();

    [Theory]
    [InlineData("periods=4", "insights-period-count-invalid")]
    [InlineData("baseline=median", "insights-projection-baseline-invalid")]
    [InlineData("periods=4&baseline=median", "insights-period-count-invalid", "insights-projection-baseline-invalid")]
    public Task WhenTheRequestIsInvalid(string query, params string[] expectedCodes) =>
        ScenarioRunner.Create("Getting a projection that is not offered", _scenarioOutput)
            .Given("a registered user with monthly settings", ARegisteredUserWithMonthlySettings)
            .When("the user gets a projection that is not offered", () => GettingTheProjection(query))
            .Then<HttpResponseMessage>("each invalid value is reported", response => EachInvalidValueIsReported(response, expectedCodes))
            .PlayAsync();

    private async Task ARegisteredUserWithMonthlySettings()
    {
        _user = await AUser().SavedInDbAsync(server.Database);
        await new BudgetForTest(_user, server.Database).SettingsAsync(
            """{"effectiveDate":"2026-01-01","intervalType":"monthly","frequency":1}""");
    }

    private async Task TheUserEarnedAndSpent()
    {
        var budget = new BudgetForTest(_user, server.Database);
        var salary = await budget.ACategoryAsync(CategoryType.Gain);
        var food = await budget.ACategoryAsync(CategoryType.Expense);
        var transferIn = await budget.ACategoryAsync(CategoryType.Gain, system: true);
        var transferOut = await budget.ACategoryAsync(CategoryType.Expense, system: true);
        await budget.ATransactionAsync(salary, new DateOnly(2026, 8, 15), 3000m);
        await budget.ATransactionAsync(food, new DateOnly(2026, 9, 2), 1500m);
        await budget.ATransactionAsync(salary, new DateOnly(2026, 10, 1), 3000m);
        await budget.ATransactionAsync(food, new DateOnly(2026, 10, 31), 3300m);
        await budget.ATransactionAsync(transferIn, new DateOnly(2026, 10, 5), 700m);
        await budget.ATransactionAsync(transferOut, new DateOnly(2026, 10, 5), 800m);
        await budget.ATransactionAsync(salary, new DateOnly(2026, 11, 1), 9999m);
    }

    private async Task AnotherUserEarnedAndSpent()
    {
        var other = await AUser().SavedInDbAsync(server.Database);
        var budget = new BudgetForTest(other, server.Database);
        await budget.ATransactionAsync(await budget.ACategoryAsync(CategoryType.Gain), new DateOnly(2026, 10, 1), 5555m);
    }

    private async Task<HttpResponseMessage> GettingTheProjection(string query)
    {
        using var client = server.CreateClientFor(_user.IdentityObjectId);
        return await client.GetAsync(new Uri($"/api/v2/insights/projection?{query}&asOfDate=2026-11-15", UriKind.Relative));
    }

    private static async Task TheAverageIsProjected(Ensure<HttpResponseMessage> response)
    {
        response.Should().BeValid();
        response.Value.StatusCode.Should().Be(HttpStatusCode.OK);
        var projection = await response.Value.Content.ReadFromJsonAsync<ProjectionJson>();
        projection.Should().BeEquivalentTo(
            new ProjectionJson(
                3, MonthOf(new DateOnly(2026, 10, 1)), 2000m, 1600m, 400m,
                [
                    new PeriodFlowJson(MonthOf(new DateOnly(2026, 8, 1)), 3000m, 0m, 3000m),
                    new PeriodFlowJson(MonthOf(new DateOnly(2026, 9, 1)), 0m, 1500m, -1500m),
                    new PeriodFlowJson(MonthOf(new DateOnly(2026, 10, 1)), 3000m, 3300m, -300m)
                ],
                [
                    new PeriodFlowJson(MonthOf(new DateOnly(2026, 11, 1)), 2000m, 1600m, 400m),
                    new PeriodFlowJson(MonthOf(new DateOnly(2026, 12, 1)), 2000m, 1600m, 400m),
                    new PeriodFlowJson(MonthOf(new DateOnly(2027, 1, 1)), 2000m, 1600m, 400m)
                ],
                6000m, 4800m, 1200m,
                [new RangeOptionJson(3, new RangeJson("month", 3)), new RangeOptionJson(6, new RangeJson("month", 6)), new RangeOptionJson(12, new RangeJson("year", 1))]),
            options => options.WithStrictOrdering());
    }

    private static async Task TheLastCompletedMonthIsProjected(Ensure<HttpResponseMessage> response)
    {
        response.Should().BeValid();
        response.Value.StatusCode.Should().Be(HttpStatusCode.OK);
        var projection = await response.Value.Content.ReadFromJsonAsync<ProjectionJson>();
        projection.Should().BeEquivalentTo(new { BaselinePeriods = 1, Income = 3000m, Spending = 3300m, Net = -300m, TotalNet = -900m });
    }

    private static async Task EachInvalidValueIsReported(Ensure<HttpResponseMessage> response, string[] expectedCodes)
    {
        response.Should().BeValid();
        response.Value.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        var problem = await response.Value.Content.ReadFromJsonAsync<ValidationProblemJson>();
        problem!.Errors.Keys.Should().BeEquivalentTo(expectedCodes);
    }

    private static PeriodJson MonthOf(DateOnly start) => new(start, start.AddMonths(1).AddDays(-1));

    private sealed record ValidationProblemJson(Dictionary<string, string[]> Errors);

    private sealed record ProjectionJson(
        int BaselinePeriods,
        PeriodJson LastCompletedPeriod,
        decimal Income,
        decimal Spending,
        decimal Net,
        IReadOnlyList<PeriodFlowJson> History,
        IReadOnlyList<PeriodFlowJson> Series,
        decimal TotalIncome,
        decimal TotalSpending,
        decimal TotalNet,
        IReadOnlyList<RangeOptionJson> Ranges);

    private sealed record PeriodJson(DateOnly Start, DateOnly End);

    private sealed record PeriodFlowJson(PeriodJson Period, decimal Income, decimal Spending, decimal Net);

    private sealed record RangeJson(string Unit, int Amount);

    private sealed record RangeOptionJson(int Periods, RangeJson Range);
}
