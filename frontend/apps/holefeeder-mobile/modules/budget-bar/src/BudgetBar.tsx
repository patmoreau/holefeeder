import { requireNativeView } from 'expo';
import { BudgetBarProps } from './BudgetBar.types';

const NativeView = requireNativeView<BudgetBarProps>('BudgetBar');

export default function BudgetBar(props: BudgetBarProps) {
  return <NativeView {...props} />;
}
