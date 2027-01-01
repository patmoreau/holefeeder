using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.Insights.Core;

internal static class PeriodSequence
{
    public static IReadOnlyList<Period> From(Period current, PeriodSettings settings, int firstOffset, int count)
    {
        var stepping = settings.IntervalType == IntervalType.OneTime
            ? PeriodSettings.Valid(current.Start, IntervalType.Daily, 1)
            : settings;
        return Enumerable.Range(firstOffset, count)
            .Select(offset => Period.Containing(
                stepping.IntervalType.AddIteration(current.Start, offset * stepping.Frequency), stepping))
            .ToList();
    }
}
