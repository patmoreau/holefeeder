using Holefeeder.Service.Insights.Core.GetProjection;

namespace Holefeeder.ServiceTests.Insights.Core.GetProjection;

public class ProjectionBaselineTests
{
    [Theory]
    [InlineData("average", "Average")]
    [InlineData("lastPeriod", "LastPeriod")]
    [InlineData(" LASTPERIOD ", "LastPeriod")]
    public void Create_AcceptsTheOfferedBaselines(string value, string expected)
    {
        var result = ProjectionBaseline.Create(value);

        result.Should().BeSuccessful();
        result.Value.Name.Should().Be(expected);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("  ")]
    public void Create_DefaultsToTheAverage_WhenNoBaselineIsGiven(string? value)
    {
        var result = ProjectionBaseline.Create(value);

        result.Should().BeSuccessful();
        result.Value.Should().Be(ProjectionBaseline.Average);
    }

    [Theory]
    [InlineData("median")]
    [InlineData("0")]
    public void Create_Fails_WhenTheBaselineIsNotOffered(string value)
    {
        var result = ProjectionBaseline.Create(value);

        result.Should().BeFailure().And.WithError(ProjectionBaselineErrors.Invalid);
    }
}
