using Holefeeder.Service.Support.Core;

namespace Holefeeder.Service.CategoryBudgets.Core.GetCategoryBudgets;

internal sealed record GetCategoryBudgetsRequest(User User, DateOnly Today);
