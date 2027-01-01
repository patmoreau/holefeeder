import { tk } from '@holefeeder/shared/core';
import { translate } from '@/shared/i18n/translate';
import type { Overview } from '../domain/overview';
import { ChoiceSwitch } from './ChoiceSwitch';
import { flowPointOf } from './flow-point';
import { FlowChart } from './FlowChart';
import { rangeChoices } from './range-choices';

export const IncomeExpenseChart = ({
  overview,
  periods,
  onPeriodsChange,
}: {
  overview: Overview;
  periods: number;
  onPeriodsChange: (periods: number) => void;
}) => (
  <FlowChart
    testID="insights"
    title={translate(tk.insights.chart.title)}
    points={overview.series.map(flowPointOf)}
    totals={{ income: overview.totalIncome, spending: overview.totalSpending, net: overview.totalNet }}
    controls={<ChoiceSwitch testID="insights-range" choices={rangeChoices(overview.ranges)} value={periods} onChange={onPeriodsChange} />}
  />
);
