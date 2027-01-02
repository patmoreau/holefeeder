using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.CategoryBudgets.Core;

internal sealed record CategoryBill(Id CategoryId, CashflowSchedule Schedule);
