namespace Holefeeder.Service.Shared.Core;

internal static class TagOrder
{
    public static IComparer<string> Alphabetical => StringComparer.InvariantCulture;
}
