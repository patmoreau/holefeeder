import { CategoryTypes, type AsyncResult, DateIntervalTypes, DateOnly, Money } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { waitFor } from '@testing-library/react-native';
import { aSummaryData } from '@/summary/__tests__/summary-data-for-test';
import { SummaryRepositoryInMemory } from '@/summary/__tests__/summary-repository-in-memory';
import { Projection } from '../projection';
import { ProjectionBaselines } from '../projection-baseline';
import { WatchProjectionUseCase } from './watch-projection-use-case';

describe('WatchProjectionUseCase', () => {
  const settings = aSettings({ effectiveDate: DateOnly.valid('2026-01-01'), intervalType: DateIntervalTypes.monthly, frequency: 1 });
  let repository: SummaryRepositoryInMemory;

  beforeEach(() => {
    repository = SummaryRepositoryInMemory();
  });

  const watch = async () => {
    let result: AsyncResult<Projection> | undefined;
    const useCase = WatchProjectionUseCase(settings, repository, DateOnly.valid('2026-11-10'), 3, ProjectionBaselines.lastPeriod);
    const unsubscribe = useCase.watch((data) => {
      result = data;
    });
    await waitFor(() => expect(result).toBeDefined());
    unsubscribe();
    return result!;
  };

  it('projects the watched income and expenses', async () => {
    repository.add(aSummaryData({ type: CategoryTypes.gain, date: DateOnly.valid('2026-10-01'), total: Money.valid(4200) }));

    const result = await watch();

    expect(result.isSuccess && result.value.totals).toEqual({ gains: 12600, expenses: 0, net: 12600 });
  });

  it('returns failure when the repository fails', async () => {
    repository.isFailing(['error']);

    expect(await watch()).toBeFailureWithErrors(['error']);
  });

  it('returns loading when the repository is loading', async () => {
    repository.isLoading();

    expect(await watch()).toBeLoading();
  });
});
