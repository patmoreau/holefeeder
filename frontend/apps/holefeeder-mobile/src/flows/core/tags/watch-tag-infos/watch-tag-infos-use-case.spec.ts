import { type AsyncResult } from '@holefeeder/shared/core';
import { aTagInfo } from '../__tests__/tag-info-for-test';
import { TagsRepositoryInMemory } from '../__tests__/tags-repository-for-test';
import { TagInfo } from '../tag-info';
import { WatchTagInfosUseCase } from './watch-tag-infos-use-case';

describe('WatchTagInfosUseCase', () => {
  let repository: TagsRepositoryInMemory;

  const watched = () => {
    let result: AsyncResult<TagInfo[]> | undefined;
    WatchTagInfosUseCase(repository).watch((data) => (result = data));
    return result;
  };

  beforeEach(() => {
    repository = TagsRepositoryInMemory();
  });

  it('sorts accented tags with their letter', () => {
    const [zoo, epicerie, epargne, ecole, auto] = ['zoo', 'épicerie', 'epargne', 'école', 'auto'].map((tag) => aTagInfo({ tag }));
    repository.add(zoo, epicerie, epargne, ecole, auto);

    expect(watched()).toBeSuccessWithValue([auto, ecole, epargne, epicerie, zoo]);
  });

  it('is loading while the repository is loading', () => {
    repository.isLoading();

    expect(watched()).toBeLoading();
  });

  it('propagates a repository failure', () => {
    repository.isFailing(['boom']);

    expect(watched()).toBeFailureWithErrors(['boom']);
  });
});
