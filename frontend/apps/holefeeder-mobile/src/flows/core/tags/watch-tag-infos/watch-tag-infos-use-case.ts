import { type AsyncResult, Result } from '@holefeeder/shared/core';
import { TagInfo } from '../tag-info';
import { TagsRepository } from '../tags-repository';

export const WatchTagInfosUseCase = (repository: TagsRepository) => {
  const watch = (onDataChange: (result: AsyncResult<TagInfo[]>) => void) =>
    repository.watch((result) =>
      onDataChange(result.isSuccess ? Result.success([...result.value].sort((a, b) => a.tag.localeCompare(b.tag))) : result)
    );

  return { watch: watch };
};
