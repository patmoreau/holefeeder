using System.Diagnostics;

using Npgsql;

using OpenTelemetry.Trace;

namespace Holefeeder.Service.Extensions;

internal static class Tracing
{
    private const string TraceStoreKey = "OTEL_EXPORTER_OTLP_ENDPOINT";

    internal static IServiceCollection AddTracing(this IServiceCollection services, IConfiguration configuration)
    {
        if (string.IsNullOrWhiteSpace(configuration[TraceStoreKey]))
        {
            return services;
        }

        services.AddOpenTelemetry().WithTracing(tracing => tracing
            .SetSampler(new ParentBasedSampler(new OnlyRequestsStartTraces()))
            .AddAspNetCoreInstrumentation(options => options.Filter = context => !IsHealthCheck(context.Request.Path))
            .AddNpgsql()
            .AddOtlpExporter());

        return services;
    }

    private static bool IsHealthCheck(PathString path) =>
        WebApplicationExtensions.HealthPaths.Any(healthPath =>
            path.Value?.EndsWith(healthPath, StringComparison.OrdinalIgnoreCase) == true);

    private sealed class OnlyRequestsStartTraces : Sampler
    {
        public override SamplingResult ShouldSample(in SamplingParameters samplingParameters) =>
            new(samplingParameters.Kind == ActivityKind.Server
                ? SamplingDecision.RecordAndSample
                : SamplingDecision.Drop);
    }
}
