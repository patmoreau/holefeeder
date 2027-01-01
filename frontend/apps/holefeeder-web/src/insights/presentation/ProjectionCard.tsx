import { tk } from '@holefeeder/shared/core';
import { Alert, Skeleton, Stack, Typography } from '@mui/material';
import { translate } from '@/shared/i18n/translate';
import { Section } from '@/shared/presentation/Section';
import { currency } from '@/shared/presentation/tone';
import { useProjection } from '../api/use-projection';
import type { PeriodFlow } from '../domain/overview';
import { type Projection, type ProjectionBaseline, ProjectionBaselines } from '../domain/projection';
import { ChoiceSwitch } from './ChoiceSwitch';
import { flowPointOf } from './flow-point';
import { FlowChart, type FlowPoint } from './FlowChart';
import { longPeriodLabel } from './period-label';
import { rangeChoices } from './range-choices';
import { useProjectionChoices } from './use-projection-choices';

const projectedPointOf = (flow: PeriodFlow): FlowPoint => {
  const point = flowPointOf(flow);
  return { ...point, title: translate(tk.insights.projection.projectedPeriod, { period: point.title }) };
};

const noteOf = (projection: Projection, baseline: ProjectionBaseline) => {
  const amounts = { income: currency(projection.income), expenses: currency(projection.spending) };
  return baseline === ProjectionBaselines.lastPeriod
    ? translate(tk.insights.projection.lastPeriodNote, { ...amounts, period: longPeriodLabel(projection.lastCompletedPeriod) })
    : translate(tk.insights.projection.averageNote, { ...amounts, count: projection.baselinePeriods });
};

const Content = () => {
  const { baseline, chooseBaseline, periods, choosePeriods } = useProjectionChoices();
  const projection = useProjection(baseline, periods);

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

  if (projection.value.baselinePeriods === 0)
    return (
      <Typography data-testid="insights-projection-empty" sx={{ py: 2.5, fontSize: 15, color: 'text.secondary' }}>
        {translate(tk.insights.projection.empty)}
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
      note={noteOf(projection.value, baseline)}
      controls={
        <Stack direction={{ xs: 'column', md: 'row' }} useFlexGap sx={{ gap: 1.5, width: { xs: '100%', md: 'auto' } }}>
          <ChoiceSwitch
            testID="insights-projection-baseline"
            choices={[
              { value: ProjectionBaselines.average, label: translate(tk.insights.projection.average) },
              { value: ProjectionBaselines.lastPeriod, label: translate(tk.insights.projection.lastPeriod) },
            ]}
            value={baseline}
            onChange={chooseBaseline}
          />
          <ChoiceSwitch testID="insights-projection-range" choices={rangeChoices(ranges)} value={periods} onChange={choosePeriods} />
        </Stack>
      }
    />
  );
};

export const ProjectionCard = () => (
  <Section title={translate(tk.insights.projection.title)} testID="insights-projection-section">
    <Content />
  </Section>
);
