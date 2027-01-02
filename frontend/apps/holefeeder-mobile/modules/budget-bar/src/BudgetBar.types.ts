import type { StyleProp, ViewStyle } from 'react-native';

export type BudgetBarProps = {
  usedShare: number;
  elapsedShare: number;
  color: string;
  trackColor: string;
  markerColor: string;
  style?: StyleProp<ViewStyle>;
};
