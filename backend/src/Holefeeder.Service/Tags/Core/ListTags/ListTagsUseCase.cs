using DrifterApps.Seeds.FluentResult;

using Holefeeder.Service.Shared.Core;

namespace Holefeeder.Service.Tags.Core.ListTags;

internal sealed class ListTagsUseCase(ITags tags)
{
    public async Task<Result<IReadOnlyList<TagSummary>>> HandleAsync(ListTagsRequest request, CancellationToken cancellationToken)
    {
        var summaries = await tags.ListAsync(request.User, cancellationToken);
        if (summaries.IsFailure)
        {
            return summaries.Error;
        }

        return summaries.Value.OrderBy(summary => summary.Tag, TagOrder.Alphabetical).ToList();
    }
}
