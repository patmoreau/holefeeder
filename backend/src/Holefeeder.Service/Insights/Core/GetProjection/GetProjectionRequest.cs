using Holefeeder.Service.Support.Core;

namespace Holefeeder.Service.Insights.Core.GetProjection;

internal sealed record GetProjectionRequest(User User, DateOnly Today, PeriodCount Periods, ProjectionBaseline Baseline);
