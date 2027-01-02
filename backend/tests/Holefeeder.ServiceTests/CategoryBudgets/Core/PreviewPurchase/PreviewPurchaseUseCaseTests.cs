using System.Globalization;

using Holefeeder.Service.CategoryBudgets.Core.PreviewPurchase;
using Holefeeder.Service.Shared.Core;
using Holefeeder.ServiceTests.CategoryBudgets.TestKit;

namespace Holefeeder.ServiceTests.CategoryBudgets.Core.PreviewPurchase;

public class PreviewPurchaseUseCaseTests
{
    private static readonly DateOnly Today = new(2027, 1, 18);

    private readonly CategoryBudgetsInMemory _categoryBudgets = new();
    private readonly Id _restaurants;

    public PreviewPurchaseUseCaseTests()
    {
        _categoryBudgets.Use(PeriodSettings.Valid(new DateOnly(2026, 1, 1), IntervalType.Monthly, 1));
        _restaurants = _categoryBudgets.Add("Restaurants", 250m);
    }

    [Theory]
    [InlineData(228, 0, "Unchanged", 22, 0)]
    [InlineData(100, 10, "Leaves", 140, 0)]
    [InlineData(228, 22, "UsesAll", 0, 0)]
    [InlineData(228, 35, "Exceeds", 0, 13)]
    [InlineData(260, 30, "ExceedsMore", 0, 40)]
    public async Task HandleAsync_TellsWhatThePurchaseDoesToTheBudget(
        decimal spent, decimal amount, string outcome, decimal remaining, decimal excess)
    {
        _categoryBudgets.Spend(_restaurants, Today, spent);

        var preview = await PreviewAsync(_restaurants, Today, amount);

        preview.Outcome.Should().Be(Enum.Parse<PurchaseOutcome>(outcome));
        preview.Before!.Used.Should().Be(spent);
        preview.After.Should().BeEquivalentTo(new { Used = spent + amount, Remaining = remaining, Excess = excess });
    }

    [Theory]
    [InlineData("2026-12-31", false)]
    [InlineData("2027-01-01", true)]
    [InlineData("2027-01-31", true)]
    [InlineData("2027-02-01", false)]
    public async Task HandleAsync_CoversOnlyTheCurrentPeriod(string date, bool tracked)
    {
        var preview = await PreviewAsync(_restaurants, DateOnly.Parse(date, CultureInfo.InvariantCulture), 10m);

        (preview.Outcome != PurchaseOutcome.NotTracked).Should().Be(tracked);
    }

    [Fact]
    public async Task HandleAsync_TracksNothing_WhenTheCategoryHasNoBudget()
    {
        var preview = await PreviewAsync(AnId(), Today, 10m);

        preview.Should().Be(PurchasePreview.NotTracked);
    }

    private async Task<PurchasePreview> PreviewAsync(Id categoryId, DateOnly date, decimal amount)
    {
        var result = await new PreviewPurchaseUseCase(_categoryBudgets).HandleAsync(
            new PreviewPurchaseRequest(AUser(), Today, categoryId, date, Money.Valid(amount)), CancellationToken.None);
        return result.Value;
    }
}
