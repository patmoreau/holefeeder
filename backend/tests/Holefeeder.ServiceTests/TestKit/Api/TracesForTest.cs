using System.Diagnostics;

using OpenTelemetry;

namespace Holefeeder.ServiceTests.TestKit.Api;

public sealed class TracesForTest : BaseProcessor<Activity>
{
    private static readonly TimeSpan Patience = TimeSpan.FromSeconds(5);

    private readonly List<Activity> _spans = [];
    private readonly Lock _lock = new();

    public IReadOnlyList<Activity> Spans
    {
        get
        {
            lock (_lock)
            {
                return [.. _spans];
            }
        }
    }

    public IReadOnlyList<Activity> SpansOfRequestTo(string path)
    {
        var spans = Spans;
        var request = spans.SingleOrDefault(span => IsRequestTo(span, path));
        return request is null ? [] : [.. spans.Where(span => span.TraceId == request.TraceId)];
    }

    public async Task WaitForRequestToAsync(string path)
    {
        var waiting = Stopwatch.StartNew();
        while (!Spans.Any(span => IsRequestTo(span, path)))
        {
            if (waiting.Elapsed > Patience)
            {
                throw new TimeoutException(
                    $"No trace for {path}. Recorded: {string.Join(", ", Spans.Select(span => span.DisplayName))}");
            }

            await Task.Delay(20);
        }
    }

    public override void OnEnd(Activity data)
    {
        lock (_lock)
        {
            _spans.Add(data);
        }
    }

    private static bool IsRequestTo(Activity span, string path) =>
        span.Kind == ActivityKind.Server && Equals(span.GetTagItem("url.path"), path);
}
