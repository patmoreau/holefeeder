import { DefaultSettings } from '@holefeeder/shared/core';
import { useTranslation } from 'react-i18next';
import { tk } from '@/i18n/translations';
import { AppFieldSection } from '@/shared/presentation/components/native/AppFieldSection';
import { AppListSectionTitle } from '@/shared/presentation/components/native/AppListSectionTitle';
import { AppText } from '@/shared/presentation/components/native/AppText';
import { useSettings } from '@/shared/presentation/core/use-settings';
import { PeriodSeries } from '@/summary/core/period-series';
import { usePeriodSeries } from '@/summary/presentation/core/use-period-series';
import { useInsightsRange } from './core/use-insights-range';
import { IncomeExpenseFigures } from './IncomeExpenseFigures';
import { PeriodRangePicker } from './PeriodRangePicker';

export const IncomeExpenseCard = () => {
  const { t } = useTranslation();
  const settingsResult = useSettings();
  const { periodCount, options, setPeriodCount } = useInsightsRange();
  const seriesResult = usePeriodSeries(periodCount);

  if (!seriesResult.isSuccess) return null;

  const settings = settingsResult.isSuccess ? settingsResult.value : DefaultSettings;
  const series = seriesResult.value;

  return (
    <>
      <AppListSectionTitle title={t(tk.insights.chart.title)} />
      <AppFieldSection>
        <PeriodRangePicker
          counts={options}
          selected={periodCount}
          onSelect={setPeriodCount}
          settings={settings}
          testID="insights-range-picker"
        />
        <IncomeExpenseFigures
          series={series}
          settings={settings}
          totals={PeriodSeries.totals(series)}
          accessibilitySummary={t(tk.insights.chart.summary, { count: PeriodSeries.surplusCount(series), total: series.length })}
          identifier="insights-income-expense-chart"
        />
        <AppText variant="footnote">{t(tk.insights.chart.excludesTransfers)}</AppText>
      </AppFieldSection>
    </>
  );
};
