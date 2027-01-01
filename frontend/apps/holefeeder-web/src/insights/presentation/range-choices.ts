import { tk } from '@holefeeder/shared/core';
import { translate } from '@/shared/i18n/translate';
import type { RangeOption } from '../domain/overview';
import type { Choice } from './ChoiceSwitch';

export const rangeChoices = (ranges: RangeOption[]): Choice<number>[] =>
  ranges.map(({ periods, range }) => ({ value: periods, label: translate(tk.insights.range[range.unit], { count: range.amount }) }));
