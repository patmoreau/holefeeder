using Holefeeder.Service.CategoryBudgets.Core.GetBudgetsToWatch;
using Holefeeder.Service.Shared.Core;
using Holefeeder.ServiceTests.CategoryBudgets.TestKit;

namespace Holefeeder.ServiceTests.CategoryBudgets.Core.GetBudgetsToWatch;

public class GetBudgetsToWatchUseCaseTests
{
    private static readonly DateOnly Today = new(2027, 1, 18);

    private readonly CategoryBudgetsInMemory _categoryBudgets = new();

    public GetBudgetsToWatchUseCaseTests() =>
        _categoryBudgets.Use(PeriodSettings.Valid(new DateOnly(2026, 1, 1), IntervalType.Monthly, 1));

    [Fact]
    public async Task HandleAsync_ListsTheThreeMostUsedBudgetsNeedingAttention()
    {
        Spend("Watch", 85m);
        Spend("Used", 100m);
        Spend("Over", 140m);
        Spend("Nearly used", 95m);
        Spend("On track", 20m);

        (await NamesAsync()).Should().Equal("Over", "Used", "Nearly used");
    }

    [Fact]
    public async Task HandleAsync_ListsNothing_WhenEveryBudgetIsOnTrack()
    {
        Spend("Groceries", 20m);

        (await NamesAsync()).Should().BeEmpty();
    }

    private void Spend(string category, decimal amount) => _categoryBudgets.Spend(_categoryBudgets.Add(category, 100m), Today, amount);

    private async Task<IEnumerable<string>> NamesAsync()
    {
        var result = await new GetBudgetsToWatchUseCase(_categoryBudgets)
            .HandleAsync(new GetBudgetsToWatchRequest(AUser(), Today), CancellationToken.None);
        return result.Value.Categories.Select(budget => budget.Name);
    }
}
