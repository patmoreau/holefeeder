namespace Holefeeder.Service.CategoryBudgets.Core.PreviewPurchase;

internal sealed record PurchasePreview(PurchaseOutcome Outcome, CategoryBudget? Before, CategoryBudget? After)
{
    public static PurchasePreview NotTracked { get; } = new(PurchaseOutcome.NotTracked, null, null);

    public static PurchasePreview Of(CategoryBudget before, decimal amount)
    {
        var after = before.WithPurchase(amount);
        return new PurchasePreview(OutcomeOf(before, after, amount), before, after);
    }

    private static PurchaseOutcome OutcomeOf(CategoryBudget before, CategoryBudget after, decimal amount)
    {
        if (amount == 0)
        {
            return PurchaseOutcome.Unchanged;
        }

        if (before.Excess > 0)
        {
            return PurchaseOutcome.ExceedsMore;
        }

        if (after.Excess > 0)
        {
            return PurchaseOutcome.Exceeds;
        }

        return after.Status == BudgetStatus.Used ? PurchaseOutcome.UsesAll : PurchaseOutcome.Leaves;
    }
}

internal enum PurchaseOutcome
{
    NotTracked,
    Unchanged,
    Leaves,
    UsesAll,
    Exceeds,
    ExceedsMore
}
