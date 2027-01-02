using Holefeeder.Service.CategoryBudgets.Api.GetBudgetsToWatch;
using Holefeeder.Service.CategoryBudgets.Api.GetCategoryBudgets;
using Holefeeder.Service.CategoryBudgets.Api.PreviewPurchase;
using Holefeeder.Service.CategoryBudgets.Core;
using Holefeeder.Service.CategoryBudgets.Core.GetBudgetsToWatch;
using Holefeeder.Service.CategoryBudgets.Core.GetCategoryBudgets;
using Holefeeder.Service.CategoryBudgets.Core.PreviewPurchase;
using Holefeeder.Service.CategoryBudgets.Persistence;

using Microsoft.Extensions.DependencyInjection.Extensions;

namespace Holefeeder.Service.CategoryBudgets;

internal static class CategoryBudgets
{
    public static IServiceCollection AddCategoryBudgetsServices(this IServiceCollection services)
    {
        services.TryAddSingleton(TimeProvider.System);
        return services
            .AddScoped<ICategoryBudgets, CategoryBudgetsInDatabase>()
            .AddScoped<GetCategoryBudgetsUseCase>()
            .AddScoped<GetBudgetsToWatchUseCase>()
            .AddScoped<PreviewPurchaseUseCase>();
    }

    public static IEndpointRouteBuilder MapCategoryBudgetsEndpoints(this IEndpointRouteBuilder app) =>
        app.MapGetCategoryBudgets()
            .MapGetBudgetsToWatch()
            .MapPreviewPurchase();
}
