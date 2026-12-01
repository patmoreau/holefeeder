using Holefeeder.Service.Shared.Api;

namespace Holefeeder.ServiceTests.Shared.Api;

public class AsOfDateTests
{
    private static readonly TimeProvider ServerClock = new FixedTimeProvider(new DateTimeOffset(2026, 12, 1, 2, 0, 0, TimeSpan.Zero));

    [Fact]
    public void Resolve_ReadsTheClientDate() =>
        AsOfDate.Resolve("2026-11-30", ServerClock).Should().BeSuccessful().And.WithValue(new DateOnly(2026, 11, 30));

    [Fact]
    public void Resolve_TakesTheServerDate_WhenTheClientSendsNone() =>
        AsOfDate.Resolve(null, ServerClock).Should().BeSuccessful().And.WithValue(new DateOnly(2026, 12, 1));

    [Theory]
    [InlineData("")]
    [InlineData("11/30/2026")]
    [InlineData("2026-02-30")]
    public void Resolve_Fails_WhenNotAnIsoDate(string value) =>
        AsOfDate.Resolve(value, ServerClock).Should().BeFailure().And.WithError(IsoDateErrors.AsOfDateInvalid);

    [Fact]
    public void Errors_NameTheField() =>
        IsoDateErrors.AsOfDateInvalid.Code.Should().Be("as-of-date-invalid");

    private sealed class FixedTimeProvider(DateTimeOffset now) : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => now;

        public override TimeZoneInfo LocalTimeZone => TimeZoneInfo.Utc;
    }
}
