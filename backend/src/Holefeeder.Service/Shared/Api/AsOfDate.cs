using DrifterApps.Seeds.FluentResult;

namespace Holefeeder.Service.Shared.Api;

internal static class AsOfDate
{
    public static Result<DateOnly> Resolve(string? value, TimeProvider timeProvider) =>
        value is null
            ? DateOnly.FromDateTime(timeProvider.GetLocalNow().DateTime)
            : IsoDate.Parse(value, IsoDateErrors.AsOfDateInvalid);
}
