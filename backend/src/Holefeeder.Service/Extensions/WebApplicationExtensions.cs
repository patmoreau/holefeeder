using System.Diagnostics.CodeAnalysis;

using Microsoft.AspNetCore.Diagnostics.HealthChecks;

namespace Holefeeder.Service.Extensions;

[ExcludeFromCodeCoverage]
internal static class WebApplicationExtensions
{
    private const string ReadyPath = "/ready";
    private const string StartupPath = "/health/startup";
    private const string HealthPath = "/healthz";

    internal static readonly string[] HealthPaths = [ReadyPath, StartupPath, HealthPath];

    internal static WebApplication UseHealthChecks(this WebApplication app)
    {
        app.UseHealthChecks(ReadyPath);
        app.UseHealthChecks(StartupPath);
        app.MapHealthChecks(HealthPath,
            new HealthCheckOptions
            {
                Predicate = _ => true,
            });

        return app;
    }
}
