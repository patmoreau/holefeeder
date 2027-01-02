import { type AsyncResult, Result } from '@holefeeder/shared/core';
import { render } from '@testing-library/react-native';
import { tk } from '@/i18n/translations';
import { aLightThemeState } from '@/shared/theme/__tests__/theme-state-for-test';
import { ThemeProviderForTest } from '@/shared/theme/__tests__/ThemeProviderForTest';
import { Projection } from '@/statistics/core/projection';
import { ProjectionCard } from './ProjectionCard';

const mockUseProjection = jest.fn();
jest.mock('./core/use-projection', () => ({ useProjection: () => mockUseProjection() }));
jest.mock('./core/use-projection-choices', () => ({
  useProjectionChoices: () => ({ periodCount: 6, options: [3, 6, 12], setPeriodCount: jest.fn() }),
}));
jest.mock('@/shared/presentation/core/use-settings', () => ({ useSettings: () => ({ isSuccess: false, isFailure: false, isLoading: true }) }));
jest.mock('./IncomeExpenseFigures', () => ({ IncomeExpenseFigures: () => null }));
jest.mock('./PeriodRangePicker', () => ({ PeriodRangePicker: () => null }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const renderCard = () =>
  render(
    <ThemeProviderForTest overrides={aLightThemeState()}>
      <ProjectionCard />
    </ThemeProviderForTest>
  );

describe('ProjectionCard', () => {
  const projection = (hasPlan: boolean): AsyncResult<Projection> =>
    Result.success({ hasPlan, history: [], projected: [], totals: { gains: 0, expenses: 0, net: 0 } } as unknown as Projection);

  it.each([
    ['what it is based on', projection(true), tk.insights.projection.plannedNote],
    ['that nothing is planned', projection(false), tk.insights.projection.nothingPlanned],
    ['that it could not be loaded', Result.failure(['boom']), tk.insights.projection.loadFailed],
  ])('tells %s', async (_, result, message) => {
    mockUseProjection.mockReturnValue(result);

    const { getByText } = await renderCard();

    expect(getByText(message)).toBeTruthy();
  });

  it('shows nothing while loading', async () => {
    mockUseProjection.mockReturnValue(Result.loading());

    const { toJSON } = await renderCard();

    expect(toJSON()).toBeNull();
  });
});
