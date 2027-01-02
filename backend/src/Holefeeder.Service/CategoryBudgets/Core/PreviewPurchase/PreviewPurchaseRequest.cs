using Holefeeder.Service.Shared.Core;
using Holefeeder.Service.Support.Core;

namespace Holefeeder.Service.CategoryBudgets.Core.PreviewPurchase;

internal sealed record PreviewPurchaseRequest(User User, DateOnly Today, Id CategoryId, DateOnly Date, Money Amount);
