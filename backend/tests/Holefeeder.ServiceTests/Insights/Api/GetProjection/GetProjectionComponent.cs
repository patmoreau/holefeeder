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
    public Task WhenProjectingTheBudgetsAndUpcomingBills() =>
        ScenarioRunner.Create("Projecting the budgets and the upcoming bills", _scenarioOutput)
            .Given("a registered user with monthly settings", ARegisteredUserWithMonthlySettings)
            .And("the user has a budget, a salary, a rent and a yearly insurance", TheUserPlannedTheirBudget)
            .And("another user planned too", AnotherUserPlannedToo)
            .When("the user gets the projection of three periods", () => GettingTheProjection("periods=3"))
            .Then<HttpResponseMessage>("each period holds its own budgets and bills", EachPeriodHoldsItsOwnBudgetsAndBills)
            .PlayAsync();

    [Fact]
    public Task WhenTheNumberOfPeriodsIsNotOffered() =>
        ScenarioRunner.Create("Getting a projection that is not offered", _scenarioOutput)
            .Given("a registered user with monthly settings", ARegisteredUserWithMonthlySettings)
            .When("the user gets a projection of four periods", () => GettingTheProjection("periods=4"))
            .Then<HttpResponseMessage>("the invalid value is reported", TheInvalidValueIsReported)
            .PlayAsync();

    private async Task ARegisteredUserWithMonthlySettings()
    {
        _user = await AUser().SavedInDbAsync(server.Database);
        await new BudgetForTest(_user, server.Database).SettingsAsync(
            """{"effectiveDate":"2026-01-01","intervalType":"monthly","frequency":1}""");
    }

    private async Task TheUserPlannedTheirBudget()
    {
        var budget = new BudgetForTest(_user, server.Database);
        var salary = await budget.ACategoryAsync(CategoryType.Gain);
        var food = await budget.ACategoryAsync(CategoryType.Expense, budget: 500m);
        var housing = await budget.ACategoryAsync(CategoryType.Expense);
        var insurance = await budget.ACategoryAsync(CategoryType.Expense, budget: 100m);
        var transferOut = await budget.ACategoryAsync(CategoryType.Expense, system: true, budget: 800m);
        await budget.ACashflowAsync(salary, new DateOnly(2026, 11, 20), IntervalType.Monthly, 1, 3000m);
        var rent = await budget.ACashflowAsync(housing, new DateOnly(2026, 10, 1), IntervalType.Monthly, 1, 1450m);
        await budget.APaymentAsync(rent, housing, new DateOnly(2026, 11, 1), new DateOnly(2026, 11, 1), 1450m);
        await budget.ACashflowAsync(insurance, new DateOnly(2026, 12, 5), IntervalType.Yearly, 1, 1200m);
        await budget.ACashflowAsync(transferOut, new DateOnly(2026, 11, 20), IntervalType.Monthly, 1, 900m);
        await budget.ACashflowAsync(food, new DateOnly(2026, 11, 20), IntervalType.Monthly, 1, 7777m, inactive: true);
        await budget.ATransactionAsync(food, new DateOnly(2026, 10, 31), 420m);
        await budget.ATransactionAsync(food, new DateOnly(2026, 11, 2), 620.50m);
    }

    private async Task AnotherUserPlannedToo()
    {
        var other = await AUser().SavedInDbAsync(server.Database);
        var budget = new BudgetForTest(other, server.Database);
        var category = await budget.ACategoryAsync(CategoryType.Expense, budget: 5555m);
        await budget.ACashflowAsync(category, new DateOnly(2026, 11, 20), IntervalType.Monthly, 1, 6666m);
    }

    private async Task<HttpResponseMessage> GettingTheProjection(string query)
    {
        using var client = server.CreateClientFor(_user.IdentityObjectId);
        return await client.GetAsync(new Uri($"/api/v2/insights/projection?{query}&asOfDate=2026-11-15", UriKind.Relative));
    }

    private static async Task EachPeriodHoldsItsOwnBudgetsAndBills(Ensure<HttpResponseMessage> response)
    {
        response.Should().BeValid();
        response.Value.StatusCode.Should().Be(HttpStatusCode.OK);
        var projection = await response.Value.Content.ReadFromJsonAsync<ProjectionJson>();
        projection.Should().BeEquivalentTo(
            new ProjectionJson(
                true,
                [new PeriodFlowJson(MonthOf(new DateOnly(2026, 10, 1)), 0m, 420m, -420m)],
                [
                    new PeriodFlowJson(MonthOf(new DateOnly(2026, 11, 1)), 3000m, 2170.50m, 829.50m),
                    new PeriodFlowJson(MonthOf(new DateOnly(2026, 12, 1)), 3000m, 3150m, -150m),
                    new PeriodFlowJson(MonthOf(new DateOnly(2027, 1, 1)), 3000m, 2050m, 950m)
                ],
                9000m, 7370.50m, 1629.50m,
                [new RangeOptionJson(3, new RangeJson("month", 3)), new RangeOptionJson(6, new RangeJson("month", 6)), new RangeOptionJson(12, new RangeJson("year", 1))]),
            options => options.WithStrictOrdering());
    }

    private static async Task TheInvalidValueIsReported(Ensure<HttpResponseMessage> response)
    {
        response.Should().BeValid();
        response.Value.StatusCode.Should().Be(HttpStatusCode.BadRequest);
        var problem = await response.Value.Content.ReadFromJsonAsync<ValidationProblemJson>();
        problem!.Errors.Keys.Should().Equal("insights-period-count-invalid");
    }

    private static PeriodJson MonthOf(DateOnly start) => new(start, start.AddMonths(1).AddDays(-1));

    private sealed record ValidationProblemJson(Dictionary<string, string[]> Errors);

    private sealed record ProjectionJson(
        bool HasPlan,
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
