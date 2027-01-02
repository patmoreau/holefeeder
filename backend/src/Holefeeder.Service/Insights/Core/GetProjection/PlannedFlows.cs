using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.Insights.Core.GetProjection;

internal sealed record PlannedFlows(
    IReadOnlyList<InsightCategory> Budgeted, IReadOnlyList<InsightEntry> Entries, IReadOnlyList<CategorySchedule> Schedules)
{
    public bool HasPlan(DateOnly to) =>
        Budgeted.Any(category => category.Budget > 0) || Schedules.Any(schedule => schedule.Schedule.UpcomingDates(to).Count > 0);

    public decimal Within(Period period, DateOnly dueFrom)
    {
        var amounts = Entries
            .Where(entry => entry.Date >= period.Start && entry.Date <= period.End)
            .Select(entry => (entry.CategoryId, entry.Amount))
            .Concat(Schedules.Select(schedule => (schedule.CategoryId, DueOn(schedule.Schedule, dueFrom, period.End))))
            .GroupBy(flow => flow.CategoryId, flow => flow.Item2)
            .ToDictionary(flows => flows.Key, flows => flows.Sum());
        var unusedBudgets = Budgeted.Sum(category => Math.Max(0m, category.Budget - amounts.GetValueOrDefault(category.Id)));

        return amounts.Values.Sum() + unusedBudgets;
    }

    private static decimal DueOn(CashflowSchedule schedule, DateOnly from, DateOnly to) =>
        schedule.UpcomingDates(to).Count(date => date >= from) * schedule.Amount;
}
