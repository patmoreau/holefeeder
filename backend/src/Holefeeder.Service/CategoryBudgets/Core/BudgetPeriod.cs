using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.CategoryBudgets.Core;

internal sealed record BudgetPeriod(DateOnly Start, DateOnly End, decimal ElapsedShare, int DaysLeft)
{
    public static BudgetPeriod Of(Period period, DateOnly today)
    {
        var elapsed = today.DayNumber - period.Start.DayNumber + 1;
        var length = period.End.DayNumber - period.Start.DayNumber + 1;
        return new BudgetPeriod(
            period.Start,
            period.End,
            Math.Clamp((decimal)elapsed / length, 0m, 1m),
            Math.Max(0, period.End.DayNumber - today.DayNumber));
    }

    public bool Contains(DateOnly date) => date >= Start && date <= End;
}
