using DrifterApps.Seeds.FluentResult;

using Holefeeder.Service.Shared.Core;
using Holefeeder.Service.Support.Core;

namespace Holefeeder.Service.Insights.Core.GetProjection;

internal sealed class GetProjectionUseCase(IInsights insights)
{
    public async Task<Result<Projection>> HandleAsync(GetProjectionRequest request, CancellationToken cancellationToken)
    {
        var settingsResult = await insights.GetPeriodSettingsAsync(request.User, request.Today, cancellationToken);
        if (settingsResult.IsFailure)
        {
            return settingsResult.Error;
        }

        var categoriesResult = await insights.GetCategoriesAsync(request.User, CategoryType.Expense, cancellationToken);
        if (categoriesResult.IsFailure)
        {
            return categoriesResult.Error;
        }

        var incomeResult = await GetFlowsAsync(request.User, CategoryType.Gain, [], cancellationToken);
        if (incomeResult.IsFailure)
        {
            return incomeResult.Error;
        }

        var spendingResult = await GetFlowsAsync(request.User, CategoryType.Expense, categoriesResult.Value, cancellationToken);
        if (spendingResult.IsFailure)
        {
            return spendingResult.Error;
        }

        return Projection.Of(incomeResult.Value, spendingResult.Value, request.Today, settingsResult.Value, request.Periods);
    }

    private async Task<Result<PlannedFlows>> GetFlowsAsync(
        User user, CategoryType type, IReadOnlyList<InsightCategory> budgeted, CancellationToken cancellationToken)
    {
        var entriesResult = await insights.GetEntriesAsync(user, type, cancellationToken);
        if (entriesResult.IsFailure)
        {
            return entriesResult.Error;
        }

        var schedulesResult = await insights.GetSchedulesAsync(user, type, cancellationToken);
        if (schedulesResult.IsFailure)
        {
            return schedulesResult.Error;
        }

        return new PlannedFlows(budgeted, entriesResult.Value, schedulesResult.Value);
    }
}
