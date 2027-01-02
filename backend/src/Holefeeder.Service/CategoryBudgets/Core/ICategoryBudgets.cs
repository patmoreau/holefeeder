using DrifterApps.Seeds.FluentResult;

using Holefeeder.Service.Shared.Core;
using Holefeeder.Service.Support.Core;

namespace Holefeeder.Service.CategoryBudgets.Core;

internal interface ICategoryBudgets
{
    Task<Result<PeriodSettings>> GetPeriodSettingsAsync(User user, DateOnly today, CancellationToken cancellationToken);

    Task<Result<IReadOnlyList<BudgetedCategory>>> GetBudgetedCategoriesAsync(User user, Period period, CancellationToken cancellationToken);

    Task<Result<IReadOnlyList<CategorySchedule>>> GetBillsAsync(User user, CancellationToken cancellationToken);
}
