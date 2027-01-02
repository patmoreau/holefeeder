using Dapper;

using DrifterApps.Seeds.FluentResult;

using Holefeeder.Service.CategoryBudgets.Core;
using Holefeeder.Service.Shared.Core;
using Holefeeder.Service.Shared.Persistence;

using Npgsql;

using User = Holefeeder.Service.Support.Core.User;

namespace Holefeeder.Service.CategoryBudgets.Persistence;

internal sealed partial class CategoryBudgetsInDatabase(NpgsqlDataSource dataSource, ILogger<CategoryBudgetsInDatabase> logger)
    : ICategoryBudgets
{
    public async Task<Result<PeriodSettings>> GetPeriodSettingsAsync(User user, DateOnly today, CancellationToken cancellationToken)
    {
        const string sql = """
                           SELECT s.data
                           FROM store_items s
                           WHERE s.user_id = @UserId AND s.code = 'settings'
                           LIMIT 1;
                           """;
        var parameters = new DynamicParameters(new { UserId = user.Id.Value });

        try
        {
            await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

            var data = await connection.QuerySingleOrDefaultAsync<string>(
                new CommandDefinition(sql, parameters, cancellationToken: cancellationToken));

            return data is null ? PeriodSettings.Default(today) : SettingsData.ToPeriodSettings(data, CategoryBudgetsErrors.SettingsInvalid);
        }
        catch (NpgsqlException exception)
        {
            LogReadFailed(logger, exception);
            return CategoryBudgetsErrors.ReadFailed;
        }
    }

    public async Task<Result<IReadOnlyList<BudgetedCategory>>> GetBudgetedCategoriesAsync(
        User user, Period period, CancellationToken cancellationToken)
    {
        const string sql = """
                           SELECT c.id, c.name, c.color, c.budget_amount AS budget, COALESCE(SUM(t.amount), 0) AS spent
                           FROM categories c
                           LEFT JOIN transactions t ON t.category_id = c.id AND t.date >= @Start AND t.date <= @End
                           WHERE c.user_id = @UserId AND c.type = 'Expense' AND NOT c.system AND c.budget_amount > 0
                           GROUP BY c.id, c.name, c.color, c.budget_amount;
                           """;
        var parameters = new DynamicParameters(new
        {
            UserId = user.Id.Value,
            Start = period.Start.ToDateTime(TimeOnly.MinValue),
            End = period.End.ToDateTime(TimeOnly.MinValue)
        });

        try
        {
            await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

            var rows = await connection.QueryAsync<BudgetedCategoryRow>(
                new CommandDefinition(sql, parameters, cancellationToken: cancellationToken));

            return rows.Select(row => row.ToBudgetedCategory()).ToList();
        }
        catch (NpgsqlException exception)
        {
            LogReadFailed(logger, exception);
            return CategoryBudgetsErrors.ReadFailed;
        }
    }

    public async Task<Result<IReadOnlyList<CategorySchedule>>> GetBillsAsync(User user, CancellationToken cancellationToken)
    {
        const string sql = """
                           SELECT c.category_id, c.account_id, c.effective_date, c.interval_type, c.frequency, c.amount,
                                  p.last_paid_date, p.last_cashflow_date
                           FROM cashflows c
                           INNER JOIN categories cc ON cc.id = c.category_id
                           LEFT JOIN (SELECT t.cashflow_id, MAX(t.date) AS last_paid_date, MAX(t.cashflow_date) AS last_cashflow_date
                                      FROM transactions t
                                      WHERE t.user_id = @UserId AND t.cashflow_id IS NOT NULL
                                      GROUP BY t.cashflow_id) p ON p.cashflow_id = c.id
                           WHERE c.user_id = @UserId AND NOT c.inactive AND cc.type = 'Expense' AND NOT cc.system;
                           """;
        var parameters = new DynamicParameters(new { UserId = user.Id.Value });

        try
        {
            await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);

            var rows = await connection.QueryAsync<CategoryScheduleRow>(
                new CommandDefinition(sql, parameters, cancellationToken: cancellationToken));

            return rows.Select(row => row.ToCategorySchedule(CategoryType.Expense)).ToList();
        }
        catch (NpgsqlException exception)
        {
            LogReadFailed(logger, exception);
            return CategoryBudgetsErrors.ReadFailed;
        }
    }

    [LoggerMessage(Level = LogLevel.Error, Message = "Category budgets could not be read from the database")]
    private static partial void LogReadFailed(ILogger logger, Exception exception);
}

internal static class CategoryBudgetsErrors
{
    public const string CodeReadFailed = "category-budgets-read-failed";
    public const string CodeSettingsInvalid = "category-budgets-settings-invalid";

    public static UnexpectedError ReadFailed => new(CodeReadFailed);

    public static UnexpectedError SettingsInvalid => new(CodeSettingsInvalid);
}
