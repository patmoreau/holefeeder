using Holefeeder.Service.CategoryBudgets.Core;
using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.CategoryBudgets.Persistence;

internal sealed record CategoryBillRow(
    Guid CategoryId,
    Guid AccountId,
    DateOnly EffectiveDate,
    string IntervalType,
    int Frequency,
    decimal Amount,
    DateOnly? LastPaidDate,
    DateOnly? LastCashflowDate)
{
    public CategoryBill ToCategoryBill() =>
        new(
            Id.Valid(CategoryId),
            new CashflowSchedule(
                Id.Valid(AccountId),
                EffectiveDate,
                Shared.Core.IntervalType.Valid(IntervalType),
                Frequency,
                Amount,
                CategoryType.Expense,
                LastPaidDate,
                LastCashflowDate));
}
