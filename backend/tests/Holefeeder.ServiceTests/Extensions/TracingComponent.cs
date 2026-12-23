using System.Diagnostics;
using System.Net;

using DrifterApps.Seeds.FluentScenario;

using Holefeeder.Service.Support.Core;
using Holefeeder.ServiceTests.TestKit;
using Holefeeder.ServiceTests.TestKit.Api;

using Microsoft.Extensions.DependencyInjection;

using Npgsql;

using OpenTelemetry.Trace;

namespace Holefeeder.ServiceTests.Extensions;

[Collection(ComponentTestMarker.Name)]
public sealed class TracingComponent(ServerForTest server, ITestOutputHelper testOutputHelper) : IDisposable
{
    private const string SettingsPath = "/api/v2/settings";
    private const string Token = "s3cr3t-t0ken";

    private readonly ScenarioOutput _scenarioOutput = new(testOutputHelper);
    private readonly TracesForTest _traces = new();

    private User _user = null!;

    [Fact]
    public Task WhenARequestIsServed() =>
        ScenarioRunner.Create("Tracing a request that reads the database", _scenarioOutput)
            .Given("a registered user", ARegisteredUser)
            .When("the user gets the settings", GettingTheSettings)
            .Then<HttpResponseMessage>("the request succeeds although the trace store is unreachable", TheRequestSucceeds)
            .And("the trace is named after the route", TheTraceIsNamedAfterTheRoute)
            .And("the trace holds the database queries", TheTraceHoldsTheDatabaseQueries)
            .PlayAsync();

    [Fact]
    public void WhenNoTraceStoreIsConfigured() =>
        server.Services.GetService<TracerProvider>().Should().BeNull("nothing may be traced without a trace store");

    [Fact]
    public Task WhenARequestCarriesValues() =>
        ScenarioRunner.Create("Tracing a request with values in its query string and queries", _scenarioOutput)
            .Given("a registered user", ARegisteredUser)
            .When("the user gets the settings with a token in the query string", GettingTheSettingsWithATokenInTheQueryString)
            .Then("the trace holds neither the token nor the user", TheTraceHoldsNeitherTheTokenNorTheUser)
            .PlayAsync();

    [Theory]
    [InlineData("/healthz")]
    [InlineData("/ready")]
    [InlineData("/health/startup")]
    [InlineData("/gateway/healthz")]
    public async Task WhenHealthIsChecked(string path)
    {
        await using var tracedServer = server.WithTracing(_traces);
        using var client = tracedServer.CreateClient();

        using var health = await client.GetAsync(new Uri(path, UriKind.Relative), TestContext.Current.CancellationToken);
        using var other = await client.GetAsync(new Uri(SettingsPath, UriKind.Relative), TestContext.Current.CancellationToken);
        await _traces.WaitForRequestToAsync(SettingsPath);

        health.StatusCode.Should().Be(HttpStatusCode.OK);
        _traces.SpansOfRequestTo(path).Should().BeEmpty("health checks would drown out the real requests");
    }

    [Fact]
    public async Task WhenTheDatabaseIsUsedOutsideARequest()
    {
        await using var tracedServer = server.WithTracing(_traces);
        await using var command = tracedServer.Services.GetRequiredService<NpgsqlDataSource>()
            .CreateCommand("SELECT 'background work'");

        await command.ExecuteScalarAsync(TestContext.Current.CancellationToken);

        _traces.Spans.Should().BeEmpty("the job server polls the database all the time");
    }

    public void Dispose() => _traces.Dispose();

    private async Task ARegisteredUser() =>
        _user = await AUser().SavedInDbAsync(server.Database);

    private async Task<HttpResponseMessage> GettingTheSettings()
    {
        using var client = server.CreateTracedClientFor(_user.IdentityObjectId, _traces);
        var response = await client.GetAsync(new Uri(SettingsPath, UriKind.Relative));
        await _traces.WaitForRequestToAsync(SettingsPath);
        return response;
    }

    private async Task GettingTheSettingsWithATokenInTheQueryString()
    {
        using var client = server.CreateTracedClientFor(_user.IdentityObjectId, _traces);
        using var response = await client.GetAsync(new Uri($"{SettingsPath}?access_token={Token}", UriKind.Relative));
        response.StatusCode.Should().Be(HttpStatusCode.OK);
        await _traces.WaitForRequestToAsync(SettingsPath);
    }

    private void TheTraceHoldsNeitherTheTokenNorTheUser()
    {
        var recorded = string.Join('\n', _traces.SpansOfRequestTo(SettingsPath)
            .SelectMany(span => span.TagObjects.Append(new KeyValuePair<string, object?>("name", span.DisplayName)))
            .Select(tag => $"{tag.Key}={tag.Value}"));

        recorded.Should().Contain("url.query").And.Contain("db.query.text");
        recorded.Should().NotContain(Token);
        recorded.Should().NotContain(_user.Id.Value.ToString());
        recorded.Should().NotContain(_user.IdentityObjectId.Value);
    }

    private static void TheRequestSucceeds(Ensure<HttpResponseMessage> response)
    {
        response.Should().BeValid();
        response.Value.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    private void TheTraceIsNamedAfterTheRoute() =>
        _traces.SpansOfRequestTo(SettingsPath).Should()
            .ContainSingle(span => span.Kind == ActivityKind.Server)
            .Which.DisplayName.Should().Be("GET api/v2/settings");

    private void TheTraceHoldsTheDatabaseQueries() =>
        _traces.SpansOfRequestTo(SettingsPath)
            .Where(span => span.Source.Name == "Npgsql")
            .Select(span => span.GetTagItem("db.query.text"))
            .OfType<string>()
            .Should().Contain(query => query.Contains("store_items", StringComparison.OrdinalIgnoreCase));
}
