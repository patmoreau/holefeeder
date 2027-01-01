import type { PeriodFlow } from '../domain/overview';
import type { FlowPoint } from './FlowChart';
import { longPeriodLabel, periodLabel } from './period-label';

export const flowPointOf = ({ period, income, spending, net }: PeriodFlow): FlowPoint => ({
  key: period.start,
  label: periodLabel(period),
  title: longPeriodLabel(period),
  income: income,
  spending: spending,
  net: net,
});
