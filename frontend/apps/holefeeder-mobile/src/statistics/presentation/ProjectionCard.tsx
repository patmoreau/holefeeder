import { DefaultSettings } from '@holefeeder/shared/core';
import { useTranslation } from 'react-i18next';
import { tk } from '@/i18n/translations';
import { AppFieldSection } from '@/shared/presentation/components/native/AppFieldSection';
import { AppListSectionTitle } from '@/shared/presentation/components/native/AppListSectionTitle';
import { AppText } from '@/shared/presentation/components/native/AppText';
import { useSettings } from '@/shared/presentation/core/use-settings';
import { useProjection } from './core/use-projection';
import { useProjectionChoices } from './core/use-projection-choices';
import { IncomeExpenseFigures } from './IncomeExpenseFigures';
import { PeriodRangePicker } from './PeriodRangePicker';

export const ProjectionCard = () => {
  const { t } = useTranslation();
  const settingsResult = useSettings();
  const { periodCount, options, setPeriodCount } = useProjectionChoices();
  const projectionResult = useProjection(periodCount);

  if (projectionResult.isLoading) return null;

  if (projectionResult.isFailure || !projectionResult.value.hasPlan) {
    return (
      <>
        <AppListSectionTitle title={t(tk.insights.projection.title)} />
        <AppFieldSection>
          <AppText variant="footnote">
            {t(projectionResult.isFailure ? tk.insights.projection.loadFailed : tk.insights.projection.nothingPlanned)}
          </AppText>
        </AppFieldSection>
      </>
    );
  }

  const settings = settingsResult.isSuccess ? settingsResult.value : DefaultSettings;
  const projection = projectionResult.value;
  const note = t(tk.insights.projection.plannedNote);

  return (
    <>
      <AppListSectionTitle title={t(tk.insights.projection.title)} />
      <AppFieldSection>
        <PeriodRangePicker
          counts={options}
          selected={periodCount}
          onSelect={setPeriodCount}
          settings={settings}
          testID="insights-projection-range-picker"
        />
        <IncomeExpenseFigures
          series={[...projection.history, ...projection.projected]}
          projectedFrom={projection.history.length}
          settings={settings}
          totals={projection.totals}
          accessibilitySummary={note}
          identifier="insights-projection-chart"
        />
        <AppText variant="footnote">{note}</AppText>
        <AppText variant="footnote">{t(tk.insights.chart.excludesTransfers)}</AppText>
      </AppFieldSection>
    </>
  );
};
