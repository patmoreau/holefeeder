using DrifterApps.Seeds.FluentResult;

using Holefeeder.Service.CategoryBudgets.Core.PreviewPurchase;
using Holefeeder.Service.Shared.Api;
using Holefeeder.Service.Shared.Core;

using Microsoft.AspNetCore.Mvc;

using User = Holefeeder.Service.Support.Core.User;

namespace Holefeeder.Service.CategoryBudgets.Api.PreviewPurchase;

internal sealed record PreviewPurchaseRequestRaw(
    [FromQuery(Name = "categoryId")] string? CategoryIdRaw,
    [FromQuery(Name = "date")] string? DateRaw,
    [FromQuery(Name = "amount")] string? AmountRaw,
    [FromQuery(Name = "asOfDate")] string? AsOfDateRaw)
{
    public static Result<PreviewPurchaseRequest> ToPreviewPurchaseRequest(PreviewPurchaseRequestRaw raw, User user, TimeProvider timeProvider)
    {
        var categoryId = Id.Create(raw.CategoryIdRaw);
        var date = IsoDate.Parse(raw.DateRaw, IsoDateErrors.DateInvalid);
        var amount = Money.Create(raw.AmountRaw);
        var today = AsOfDate.Resolve(raw.AsOfDateRaw, timeProvider);

        var validation = ResultAggregate.Create();
        AddFailure(validation, categoryId);
        AddFailure(validation, date);
        AddFailure(validation, amount);
        AddFailure(validation, today);

        return validation.OnSuccess<PreviewPurchaseRequest>(() =>
            new PreviewPurchaseRequest(user, today.Value, categoryId.Value, date.Value, amount.Value));
    }

    private static void AddFailure<T>(ResultAggregate validation, Result<T> result)
    {
        if (result.IsFailure)
        {
            validation.AddResult(result.Error);
        }
    }
}
