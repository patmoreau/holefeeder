import { type AsyncResult, DateIntervalTypes, DateOnly, withDate } from '@holefeeder/shared/core';
import { aSettings } from '@holefeeder/shared/testkit';
import { waitFor } from '@testing-library/react-native';
import { aCashflowVariation } from '@/flows/core/flows/__tests__/cashflow-variation-for-test';
import { FlowsRepositoryInMemory } from '@/flows/core/flows/__tests__/flows-repository-in-memory';
import { UpcomingFlow } from '@/flows/core/flows/upcoming-flow';
import { WatchUpcomingFlowsUseCase } from '@/flows/core/flows/watch-upcoming/watch-upcoming-flows-use-case';

describe('WatchUpcomingFlowsUseCase', () => {
  const asOfDate = DateOnly.valid('2026-11-01');
  const settings = aSettings({
    effectiveDate: asOfDate,
    intervalType: DateIntervalTypes.monthly,
    frequency: 1,
  });
  let repository: FlowsRepositoryInMemory;
  let useCase: ReturnType<typeof WatchUpcomingFlowsUseCase>;

  beforeEach(() => {
    repository = FlowsRepositoryInMemory();
    useCase = WatchUpcomingFlowsUseCase(settings, repository, asOfDate);
  });

  it('should return upcoming flows when repository succeeds', async () => {
    const firstCashflow = aCashflowVariation({
      effectiveDate: withDate(asOfDate).addWeeks(2).toDateOnly(),
      intervalType: DateIntervalTypes.monthly,
      frequency: 1,
      lastPaidDate: undefined,
      lastCashflowDate: undefined,
    });
    repository.addCashflowVariations(firstCashflow);
    const secondCashflow = aCashflowVariation({
      effectiveDate: withDate(asOfDate).addWeeks(3).toDateOnly(),
      intervalType: DateIntervalTypes.monthly,
      frequency: 1,
      lastPaidDate: undefined,
      lastCashflowDate: undefined,
    });
    repository.addCashflowVariations(secondCashflow);

    let result: AsyncResult<UpcomingFlow[]> | undefined;
    const unsubscribe = useCase.watch((data) => {
      result = data;
    });

    await waitFor(() => expect(result).toBeDefined());

    expect(result).toBeSuccessWithValue([
      {
        id: firstCashflow.id,
        description: firstCashflow.description,
        amount: firstCashflow.amount,
        date: firstCashflow.effectiveDate,
        tags: firstCashflow.tags,
        categoryId: firstCashflow.categoryId,
        categoryType: firstCashflow.categoryType,
        categoryName: firstCashflow.categoryName,
        categoryColor: firstCashflow.categoryColor,
      },
      {
        id: secondCashflow.id,
        description: secondCashflow.description,
        amount: secondCashflow.amount,
        date: secondCashflow.effectiveDate,
        tags: secondCashflow.tags,
        categoryId: secondCashflow.categoryId,
        categoryType: secondCashflow.categoryType,
        categoryName: secondCashflow.categoryName,
        categoryColor: secondCashflow.categoryColor,
      },
    ]);

    unsubscribe();
  });
});
