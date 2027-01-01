import { DefaultSettings, LocalFormatter } from '@holefeeder/shared/core';
import { useTranslation } from 'react-i18next';
import { tk } from '@/i18n/translations';
import { AppFieldSection } from '@/shared/presentation/components/native/AppFieldSection';
import { AppListSectionTitle } from '@/shared/presentation/components/native/AppListSectionTitle';
import { AppSegmentedMenu } from '@/shared/presentation/components/native/AppSegmentedMenu';
import { AppText } from '@/shared/presentation/components/native/AppText';
import { useLocaleFormatter } from '@/shared/presentation/core/use-local-formatter';
import { useSettings } from '@/shared/presentation/core/use-settings';
import { ProjectionBaselines } from '@/statistics/core/projection-baseline';
import { PeriodLabel } from '@/summary/core/period-label';
import { useProjection } from './core/use-projection';
import { useProjectionChoices } from './core/use-projection-choices';
import { IncomeExpenseFigures } from './IncomeExpenseFigures';
import { PeriodRangePicker } from './PeriodRangePicker';

export const ProjectionCard = () => {
  const { t } = useTranslation();
  const { currentLocale, currencyCode } = useLocaleFormatter();
  const settingsResult = useSettings();
  const { baseline, setBaseline, periodCount, options, setPeriodCount } = useProjectionChoices();
  const projectionResult = useProjection(periodCount, baseline);

  if (!projectionResult.isSuccess) return null;

  const settings = settingsResult.isSuccess ? settingsResult.value : DefaultSettings;
  const projection = projectionResult.value;

  if (projection.baselinePeriods === 0) {
    return (
      <>
        <AppListSectionTitle title={t(tk.insights.projection.title)} />
        <AppFieldSection>
          <AppText variant="footnote">{t(tk.insights.projection.empty)}</AppText>
        </AppFieldSection>
      </>
    );
  }

  const baselineOptions = [
    { id: ProjectionBaselines.average, label: t(tk.insights.projection.average) },
    { id: ProjectionBaselines.lastPeriod, label: t(tk.insights.projection.lastPeriod) },
  ];
  const amounts = {
    income: LocalFormatter.currency(projection.gains, currentLocale, currencyCode),
    expenses: LocalFormatter.currency(projection.expenses, currentLocale, currencyCode),
  };
  const note =
    baseline === ProjectionBaselines.lastPeriod
      ? t(tk.insights.projection.lastPeriodNote, {
          ...amounts,
          period: PeriodLabel.forTooltip(projection.lastCompletedPeriod, settings, currentLocale),
        })
      : t(tk.insights.projection.averageNote, { ...amounts, count: projection.baselinePeriods });

  return (
    <>
      <AppListSectionTitle title={t(tk.insights.projection.title)} />
      <AppFieldSection>
        <AppSegmentedMenu
          options={baselineOptions}
          selectedOption={baselineOptions.find((option) => option.id === baseline) ?? baselineOptions[0]}
          onSelectOption={(option) => setBaseline(option.id)}
          onOptionLabel={(option) => option.label}
          testID="insights-projection-baseline-picker"
        />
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
          totalLabels={{
            income: t(tk.insights.projection.income),
            expenses: t(tk.insights.projection.expenses),
            net: t(tk.insights.projection.net),
          }}
          accessibilitySummary={note}
          identifier="insights-projection-chart"
        />
        <AppText variant="footnote">{note}</AppText>
        <AppText variant="footnote">{t(tk.insights.chart.excludesTransfers)}</AppText>
      </AppFieldSection>
    </>
  );
};
