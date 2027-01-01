import { PeriodRange, Settings } from '@holefeeder/shared/core';
import { useTranslation } from 'react-i18next';
import { tk } from '@/i18n/translations';
import { AppSegmentedMenu } from '@/shared/presentation/components/native/AppSegmentedMenu';

type Props = {
  counts: number[];
  selected: number;
  onSelect: (count: number) => void;
  settings: Settings;
  testID: string;
};

export const PeriodRangePicker = ({ counts, selected, onSelect, settings, testID }: Props) => {
  const { t } = useTranslation();
  const options = counts.map((count) => ({ id: String(count), count }));
  const label = ({ count }: { count: number }) => {
    const { unit, amount } = PeriodRange.span(count, settings);
    return t(tk.insights.range[unit], { count: amount });
  };

  return (
    <AppSegmentedMenu
      options={options}
      selectedOption={options.find((option) => option.count === selected) ?? options[1]}
      onSelectOption={(option) => onSelect(option.count)}
      onOptionLabel={label}
      testID={testID}
    />
  );
};
