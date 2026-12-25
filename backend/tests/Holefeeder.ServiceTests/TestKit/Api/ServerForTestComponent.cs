using Hangfire;

using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace Holefeeder.ServiceTests.TestKit.Api;

[Collection(ComponentTestMarker.Name)]
public sealed class ServerForTestComponent(ServerForTest server)
{
    [Fact]
    public void WhenTheMainServerRuns() =>
        JobServersOf(server).Should().ContainSingle("the main server runs the background jobs");

    [Fact]
    public async Task WhenATracedServerRunsNextToTheMainOne()
    {
        using var traces = new TracesForTest();
        await using var tracedServer = server.WithTracing(traces);

        JobServersOf(tracedServer).Should().BeEmpty("it would take jobs whose status only the main server can report");
    }

    private static IEnumerable<IHostedService> JobServersOf(WebApplicationFactory<Service.Api> server) =>
        server.Services.GetServices<IHostedService>().OfType<BackgroundJobServerHostedService>();
}
