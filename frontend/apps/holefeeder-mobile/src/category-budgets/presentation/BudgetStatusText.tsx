import { LocalFormatter } from '@holefeeder/shared/core';
import { useTranslation } from 'react-i18next';
import { AppModifiers } from '@/shared/presentation/components/native/AppModifiers';
import { AppText, type ThemedTextVariant } from '@/shared/presentation/components/native/AppText';
import { useLocaleFormatter } from '@/shared/presentation/core/use-local-formatter';
import { useTheme } from '@/shared/theme/core/use-theme';
import { fontWeight } from '@/types/theme/design-tokens';
import { type BudgetTone, BudgetLabel } from './core/budget-label';

type Props = { label: BudgetLabel; variant?: ThemedTextVariant };

export const BudgetStatusText = ({ label, variant = 'footnote' }: Props) => {
  const { t } = useTranslation();
  const { theme } = useTheme();
  const { currentLocale, currencyCode } = useLocaleFormatter();
  const { key, amount, tone } = label;

  const colors: Record<BudgetTone, string> = {
    positive: theme.colors.positive,
    warning: theme.colors.warning,
    negative: theme.colors.negative,
  };

  return (
    <AppText
      variant={variant}
      textStyle={{ color: colors[tone], fontWeight: fontWeight.semiBold }}
      modifiers={[AppModifiers.singleLine, AppModifiers.shrinkToFit(0.6)]}
    >
      {t(key, { amount: LocalFormatter.currency(amount, currentLocale, currencyCode) })}
    </AppText>
  );
};
