import { tk } from '@holefeeder/shared/core';
import { Alert, Skeleton, Stack, Typography } from '@mui/material';
import { translate } from '@/shared/i18n/translate';
import { Section } from '@/shared/presentation/Section';
import { useProjection } from '../api/use-projection';
import type { PeriodFlow } from '../domain/overview';
import { ChoiceSwitch } from './ChoiceSwitch';
import { flowPointOf } from './flow-point';
import { FlowChart, type FlowPoint } from './FlowChart';
import { rangeChoices } from './range-choices';
import { useProjectionRange } from './use-projection-range';

const projectedPointOf = (flow: PeriodFlow): FlowPoint => {
  const point = flowPointOf(flow);
  return { ...point, title: translate(tk.insights.projection.projectedPeriod, { period: point.title }) };
};

const Content = () => {
  const { periods, choose } = useProjectionRange();
  const projection = useProjection(periods);

  if (projection.isLoading)
    return (
      <Stack sx={{ py: 2.5 }}>
        <Skeleton variant="rounded" height={260} data-testid="insights-projection-loading" />
      </Stack>
    );

  if (projection.isFailure)
    return (
      <Stack sx={{ py: 2.5 }}>
        <Alert severity="error" data-testid="insights-projection-load-error">
          {translate(tk.insights.projection.loadFailed)}
        </Alert>
      </Stack>
    );

  if (!projection.value.hasPlan)
    return (
      <Typography data-testid="insights-projection-empty" sx={{ py: 2.5, fontSize: 15, color: 'text.secondary' }}>
        {translate(tk.insights.projection.nothingPlanned)}
      </Typography>
    );

  const { history, series, ranges, totalIncome, totalSpending, totalNet } = projection.value;

  return (
    <FlowChart
      testID="insights-projection"
      title={translate(tk.insights.projection.title)}
      points={[...history.map(flowPointOf), ...series.map(projectedPointOf)]}
      projectedFrom={history.length}
      totals={{ income: totalIncome, spending: totalSpending, net: totalNet }}
      totalLabels={{
        income: translate(tk.insights.projection.income),
        expenses: translate(tk.insights.projection.expenses),
        net: translate(tk.insights.projection.net),
      }}
      note={translate(tk.insights.projection.plannedNote)}
      controls={<ChoiceSwitch testID="insights-projection-range" choices={rangeChoices(ranges)} value={periods} onChange={choose} />}
    />
  );
};

export const ProjectionCard = () => (
  <Section title={translate(tk.insights.projection.title)} testID="insights-projection-section">
    <Content />
  </Section>
);
