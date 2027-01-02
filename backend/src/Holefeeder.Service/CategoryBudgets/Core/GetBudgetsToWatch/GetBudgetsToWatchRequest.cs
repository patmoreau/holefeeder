using Holefeeder.Service.Support.Core;

namespace Holefeeder.Service.CategoryBudgets.Core.GetBudgetsToWatch;

internal sealed record GetBudgetsToWatchRequest(User User, DateOnly Today);
