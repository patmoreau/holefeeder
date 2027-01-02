using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.CategoryBudgets.Core;

internal sealed record CategoryBudget(
    Id CategoryId, string Name, string Color, decimal Budget, decimal Spent, decimal Upcoming, decimal ElapsedShare)
{
    private const decimal WatchFromShare = 0.8m;

    public decimal Used => Spent + Upcoming;

    public decimal Remaining => Math.Max(0m, Budget - Used);

    public decimal Excess => Math.Max(0m, Used - Budget);

    public decimal UsedShare => Used / Budget;

    public int UsedPercentage => (int)(Used > Budget ? Math.Ceiling(UsedShare * 100) : Math.Floor(UsedShare * 100));

    public BudgetStatus Status
    {
        get
        {
            if (Spent > Budget)
            {
                return BudgetStatus.Over;
            }

            if (Used > Budget)
            {
                return BudgetStatus.OverExpected;
            }

            if (Used == Budget)
            {
                return BudgetStatus.Used;
            }

            return UsedShare >= WatchFromShare && UsedShare > ElapsedShare ? BudgetStatus.Watch : BudgetStatus.OnTrack;
        }
    }

    public bool NeedsAttention => Status != BudgetStatus.OnTrack;

    public CategoryBudget WithPurchase(decimal amount) => this with { Spent = Spent + amount };
}
