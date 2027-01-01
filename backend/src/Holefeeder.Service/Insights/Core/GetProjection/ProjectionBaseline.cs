using DrifterApps.Seeds.FluentResult;

namespace Holefeeder.Service.Insights.Core.GetProjection;

internal sealed record ProjectionBaseline
{
    public static readonly ProjectionBaseline Average = new(nameof(Average));
    public static readonly ProjectionBaseline LastPeriod = new(nameof(LastPeriod));

    private static readonly ProjectionBaseline[] All = [Average, LastPeriod];

    private ProjectionBaseline(string name) => Name = name;

    public string Name { get; }

    public static Result<ProjectionBaseline> Create(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return Average;
        }

        return All.FirstOrDefault(baseline => string.Equals(baseline.Name, value.Trim(), StringComparison.OrdinalIgnoreCase)) is { } offered
            ? offered
            : ProjectionBaselineErrors.Invalid;
    }
}

internal static class ProjectionBaselineErrors
{
    public const string CodeInvalid = "insights-projection-baseline-invalid";

    public static ResultError Invalid => new(CodeInvalid);
}
