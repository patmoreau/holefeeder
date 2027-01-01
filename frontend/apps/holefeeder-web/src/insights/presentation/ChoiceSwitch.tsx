import { ToggleButton, ToggleButtonGroup } from '@mui/material';

export type Choice<T> = { value: T; label: string };

export const ChoiceSwitch = <T extends string | number>({
  choices,
  value,
  onChange,
  testID,
}: {
  choices: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  testID: string;
}) => (
  <ToggleButtonGroup
    exclusive
    size="small"
    value={value}
    onChange={(_, chosen: T | null) => {
      if (chosen !== null) onChange(chosen);
    }}
    data-testid={testID}
    sx={{
      bgcolor: 'action.hover',
      borderRadius: 2,
      p: 0.25,
      '& .MuiToggleButton-root': { flexGrow: 1, border: 0, borderRadius: 1.5, px: 1.5, textTransform: 'none', fontSize: 13 },
    }}
  >
    {choices.map((choice) => (
      <ToggleButton
        key={choice.value}
        value={choice.value}
        sx={{ '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'background.default', color: 'text.primary', fontWeight: 600 } }}
      >
        {choice.label}
      </ToggleButton>
    ))}
  </ToggleButtonGroup>
);
