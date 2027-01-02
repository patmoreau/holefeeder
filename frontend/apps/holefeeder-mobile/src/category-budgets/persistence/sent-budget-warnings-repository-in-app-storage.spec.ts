import { DateOnly } from '@holefeeder/shared/core';
import { anId } from '@holefeeder/shared/testkit';
import { SentBudgetWarning, SentBudgetWarningsErrors } from '@/category-budgets/core/warn-about-budgets/sent-budget-warnings-repository';
import { AppStorageInMemory } from '@/shared/__tests__/app-storage-in-memory';
import { SentBudgetWarningsRepositoryInAppStorage } from './sent-budget-warnings-repository-in-app-storage';

describe('SentBudgetWarningsRepositoryInAppStorage', () => {
  const january = DateOnly.valid('2027-01-01');
  const february = DateOnly.valid('2027-02-01');
  const sent: SentBudgetWarning[] = [
    { categoryId: anId(), level: 'watch' },
    { categoryId: anId(), level: 'over' },
  ];
  let storage: AppStorageInMemory;

  beforeEach(() => {
    storage = AppStorageInMemory();
  });

  const repositoryOf = (userId = 'user-1') => SentBudgetWarningsRepositoryInAppStorage(storage, userId);

  it('has sent nothing at first', () => {
    expect(repositoryOf().find(january)).toBeSuccessWithValue([]);
  });

  it('remembers what was sent after a restart', () => {
    repositoryOf().save(january, sent);

    expect(repositoryOf().find(january)).toBeSuccessWithValue(sent);
  });

  it('starts over in another period', () => {
    repositoryOf().save(january, sent);

    expect(repositoryOf().find(february)).toBeSuccessWithValue([]);
  });

  it('keeps users apart', () => {
    repositoryOf('user-1').save(january, sent);

    expect(repositoryOf('user-2').find(january)).toBeSuccessWithValue([]);
  });

  it.each(['not json', '{"periodStart":"2027-01-01"}', 'null'])('starts over when %s was stored', (stored) => {
    storage.setString('sent_budget_warnings_user-1', stored);

    expect(repositoryOf().find(january)).toBeSuccessWithValue([]);
  });

  it('fails when the storage fails', () => {
    storage.simulateError(new Error('disk'));

    expect(repositoryOf().find(january)).toBeFailureWithErrors([SentBudgetWarningsErrors.unreadable]);
    expect(repositoryOf().save(january, sent)).toBeFailureWithErrors([SentBudgetWarningsErrors.notSaved]);
  });
});
