using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

using DrifterApps.Seeds.FluentScenario;

using Holefeeder.Service.Shared.Core;
using Holefeeder.Service.Support.Core;
using Holefeeder.ServiceTests.TestKit;
using Holefeeder.ServiceTests.TestKit.Api;
using Holefeeder.ServiceTests.TestKit.Persistence;

namespace Holefeeder.ServiceTests.CategoryBudgets.Api;

[Collection(ComponentTestMarker.Name)]
public class CategoryBudgetsComponent(ServerForTest server, ITestOutputHelper testOutputHelper)
{
    private readonly ScenarioOutput _scenarioOutput = new(testOutputHelper);

    private User _user = null!;
    private Guid _restaurants;
    private Guid _groceries;

    [Fact]
    public Task WhenTheUserHasBudgets() =>
        ScenarioRunner.Create("Getting the budget of each category", _scenarioOutput)
            .Given("a user with two budgets", AUserWithTwoBudgets)
            .When("the user gets the budgets", () => GetAsync("?asOfDate=2027-01-18"))
            .Then<HttpResponseMessage>("both are returned", BothBudgetsAreReturned)
            .PlayAsync();

    [Fact]
    public Task WhenABudgetNeedsAttention() =>
        ScenarioRunner.Create("Getting the budgets to watch", _scenarioOutput)
            .Given("a user with two budgets", AUserWithTwoBudgets)
            .When("the user gets the budgets to watch", () => GetAsync("/to-watch?asOfDate=2027-01-18"))
            .Then<HttpResponseMessage>("only the one nearly used is returned", OnlyTheOneNearlyUsedIsReturned)
            .PlayAsync();

    [Fact]
    public Task WhenAPurchaseGoesOverTheBudget() =>
        ScenarioRunner.Create("Previewing a purchase on its budget", _scenarioOutput)
            .Given("a user with two budgets", AUserWithTwoBudgets)
            .When("the user previews a purchase", () =>
                GetAsync($"/purchase-preview?categoryId={_restaurants}&date=2027-01-20&amount=35.00&asOfDate=2027-01-18"))
            .Then<HttpResponseMessage>("the excess is returned", TheExcessIsReturned)
            .PlayAsync();

    [Fact]
    public Task WhenThePurchaseIsNotTracked() =>
        ScenarioRunner.Create("Previewing a purchase of another period", _scenarioOutput)
            .Given("a user with two budgets", AUserWithTwoBudgets)
            .When("the user previews a purchase", () =>
                GetAsync($"/purchase-preview?categoryId={_restaurants}&date=2027-02-01&amount=35.00&asOfDate=2027-01-18"))
            .Then<HttpResponseMessage>("no budget is returned", NoBudgetIsReturned)
            .PlayAsync();

    [Theory]
    [InlineData("?asOfDate=yesterday")]
    [InlineData("/to-watch?asOfDate=yesterday")]
    [InlineData("/purchase-preview?categoryId=1&date=x&amount=abc")]
    public Task WhenTheRequestIsInvalid(string path) =>
        ScenarioRunner.Create("Getting budgets with an invalid request", _scenarioOutput)
            .Given("a user with two budgets", AUserWithTwoBudgets)
            .When("the user sends it", () => GetAsync(path))
            .Then<HttpResponseMessage>("it is refused", ItIsRefused)
            .PlayAsync();

    private async Task AUserWithTwoBudgets()
    {
        _user = await AUser().SavedInDbAsync(server.Database);
        var budget = new BudgetForTest(_user, server.Database);
        await budget.SettingsAsync("""{"effectiveDate":"2026-01-01","intervalType":"monthly","frequency":1}""");
        _groceries = await budget.ACategoryAsync(CategoryType.Expense, name: "Groceries", color: "#34C759", budget: 650m);
        _restaurants = await budget.ACategoryAsync(CategoryType.Expense, name: "Restaurants", color: "#FF9500", budget: 250m);
        await budget.ATransactionAsync(_restaurants, new DateOnly(2027, 1, 10), 148m);
        await budget.ACashflowAsync(_restaurants, new DateOnly(2027, 1, 25), IntervalType.OneTime, 1, 80m);
    }

    private async Task<HttpResponseMessage> GetAsync(string path)
    {
        using var client = server.CreateClientFor(_user.IdentityObjectId);
        return await client.GetAsync(new Uri($"/api/v2/category-budgets{path}", UriKind.Relative));
    }

    private BudgetJson Restaurants => new(_restaurants, "Restaurants", "#FF9500", 250m, 148m, 80m, 228m, 22m, 0m, 91, 58.06m, "watch");

    private async Task BothBudgetsAreReturned(Ensure<HttpResponseMessage> response)
    {
        var budgets = await ReadAsync<BudgetsJson>(response);
        budgets.Period.Should().Be(new PeriodJson(new DateOnly(2027, 1, 1), new DateOnly(2027, 1, 31), 13));
        budgets.Categories.Should().Equal(
            Restaurants, new BudgetJson(_groceries, "Groceries", "#34C759", 650m, 0m, 0m, 0m, 650m, 0m, 0, 58.06m, "onTrack"));
    }

    private async Task OnlyTheOneNearlyUsedIsReturned(Ensure<HttpResponseMessage> response) =>
        (await ReadAsync<BudgetsJson>(response)).Categories.Should().Equal(Restaurants);

    private async Task TheExcessIsReturned(Ensure<HttpResponseMessage> response) =>
        (await ReadAsync<PreviewJson>(response)).Should().Be(new PreviewJson(
            "exceeds", Restaurants,
            Restaurants with { Spent = 183m, Used = 263m, Remaining = 0m, Excess = 13m, UsedPercentage = 106, Status = "overExpected" }));

    private static async Task NoBudgetIsReturned(Ensure<HttpResponseMessage> response) =>
        (await ReadAsync<PreviewJson>(response)).Should().Be(new PreviewJson("notTracked", null, null));

    private static void ItIsRefused(Ensure<HttpResponseMessage> response)
    {
        response.Should().BeValid();
        response.Value.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }

    private static async Task<T> ReadAsync<T>(Ensure<HttpResponseMessage> response)
    {
        response.Should().BeValid();
        response.Value.StatusCode.Should().Be(HttpStatusCode.OK);
        return (await response.Value.Content.ReadFromJsonAsync<T>(JsonSerializerOptions.Web))!;
    }

    private sealed record PeriodJson(DateOnly Start, DateOnly End, int DaysLeft);

    private sealed record BudgetsJson(PeriodJson Period, List<BudgetJson> Categories);

    private sealed record PreviewJson(string Outcome, BudgetJson? Before, BudgetJson? After);

    private sealed record BudgetJson(
        Guid Id, string Name, string Color, decimal Budget, decimal Spent, decimal Upcoming, decimal Used, decimal Remaining, decimal Excess,
        int UsedPercentage, decimal ElapsedPercentage, string Status);
}
