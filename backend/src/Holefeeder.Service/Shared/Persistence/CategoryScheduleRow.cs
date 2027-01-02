using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.Shared.Persistence;

internal sealed record CategoryScheduleRow(
    Guid CategoryId,
    Guid AccountId,
    DateOnly EffectiveDate,
    string IntervalType,
    int Frequency,
    decimal Amount,
    DateOnly? LastPaidDate,
    DateOnly? LastCashflowDate)
{
    public CategorySchedule ToCategorySchedule(CategoryType categoryType) =>
        new(
            Id.Valid(CategoryId),
            new CashflowSchedule(
                Id.Valid(AccountId),
                EffectiveDate,
                Shared.Core.IntervalType.Valid(IntervalType),
                Frequency,
                Amount,
                categoryType,
                LastPaidDate,
                LastCashflowDate));
}
