import { LocalFormatter, Money, NetBalance, NetBalanceKinds, NetBalanceResult, Settings, SurplusBands } from '@holefeeder/shared/core';
import { useTranslation } from 'react-i18next';
import { tk } from '@/i18n/translations';
import { AppColumn } from '@/shared/presentation/components/native/AppColumn';
import { AppModifiers } from '@/shared/presentation/components/native/AppModifiers';
import { AppRow } from '@/shared/presentation/components/native/AppRow';
import { AppText } from '@/shared/presentation/components/native/AppText';
import { useLocaleFormatter } from '@/shared/presentation/core/use-local-formatter';
import { useTheme } from '@/shared/theme/core/use-theme';
import { PeriodLabel } from '@/summary/core/period-label';
import { PeriodTotals, SeriesTotals } from '@/summary/core/period-series';
import { fontWeight } from '@/types/theme/design-tokens';
import { IncomeExpenseChartView } from './IncomeExpenseChartView';

const oneLine = [AppModifiers.singleLine, AppModifiers.shrinkToFit(0.6)];

type Props = {
  series: PeriodTotals[];
  settings: Settings;
  totals: SeriesTotals;
  projectedFrom?: number;
  accessibilitySummary: string;
  identifier: string;
};

export const IncomeExpenseFigures = ({ series, settings, totals, projectedFrom, accessibilitySummary, identifier }: Props) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { currentLocale, currencyCode } = useLocaleFormatter();

  const labels = PeriodLabel.forSeries(series, settings, currentLocale, 6);
  const currency = (amount: number) => LocalFormatter.currency(amount, currentLocale, currencyCode);

  const netLine = (balance: NetBalanceResult): { netText: string; netTone: 'positive' | 'negative' | 'neutral' } => {
    switch (balance.kind) {
      case NetBalanceKinds.saved:
        return { netText: t(tk.insights.chart.tooltipSaved, { amount: currency(balance.amount) }), netTone: 'positive' };
      case NetBalanceKinds.overspent:
        return { netText: t(tk.insights.net.overspent, { amount: currency(balance.amount) }), netTone: 'negative' };
      case NetBalanceKinds.brokeEven:
        return { netText: t(tk.insights.net.brokeEven), netTone: 'neutral' };
      case NetBalanceKinds.none:
        return { netText: '', netTone: 'neutral' };
    }
  };

  const points = series.map((period, index) => {
    const income = Money.toCents(period.gains) / 100;
    const expenses = Money.toCents(period.expenses) / 100;

    return {
      label: labels[index],
      income,
      expenses,
      tooltipTitle:
        projectedFrom !== undefined && index >= projectedFrom
          ? t(tk.insights.projection.projectedPeriod, { period: PeriodLabel.forTooltip(period, settings, currentLocale) })
          : PeriodLabel.forTooltip(period, settings, currentLocale),
      ...netLine(NetBalance.between(income, expenses)),
    };
  });

  const total = (label: string, amount: string, color?: string) => (
    <AppColumn alignment="start" spacing={2} modifiers={[AppModifiers.frame({ maxWidth: Infinity, alignment: 'leading' })]}>
      <AppText variant="footnote" modifiers={oneLine}>
        {label}
      </AppText>
      <AppText variant="defaultSemiBold" textStyle={color ? { color } : undefined} modifiers={oneLine}>
        {amount}
      </AppText>
    </AppColumn>
  );

  return (
    <>
      <IncomeExpenseChartView
        points={points}
        incomeLabel={t(tk.insights.chart.income)}
        expensesLabel={t(tk.insights.chart.expenses)}
        incomeColor={theme.colors.chartIncome}
        expensesColor={theme.colors.chartExpenses}
        bands={SurplusBands.of(points)}
        deficitLabel={t(tk.insights.chart.deficit)}
        deficitColor={theme.colors.negative}
        positiveColor={theme.colors.positive}
        negativeColor={theme.colors.negative}
        currencyCode={currencyCode}
        projectedFrom={projectedFrom}
        projectedLabel={t(tk.insights.projection.projected)}
        projectedColor={theme.colors.primary}
        accessibilitySummary={accessibilitySummary}
        identifier={identifier}
        style={{ height: 200 }}
      />
      <AppColumn alignment="start" spacing={6}>
        {projectedFrom !== undefined && (
          <AppText variant="footnote" textStyle={{ color: theme.colors.primary, fontWeight: fontWeight.semiBold }}>
            {t(tk.insights.projection.projected)}
          </AppText>
        )}
        <AppRow spacing={12} alignment="start">
          {total(t(tk.insights.chart.income), currency(totals.gains))}
          {total(t(tk.insights.chart.expenses), currency(totals.expenses))}
          {total(
            t(tk.insights.chart.net),
            currency(Math.abs(totals.net)),
            totals.net < 0 ? theme.colors.negative : totals.net > 0 ? theme.colors.positive : undefined
          )}
        </AppRow>
      </AppColumn>
    </>
  );
};
