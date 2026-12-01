import { AmountTone, Id, LocalFormatter } from '@holefeeder/shared/core';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type ViewInstance, type ViewProps } from 'react-native';
import Animated, { SharedTransition } from 'react-native-reanimated';
import { AccountDetail } from '@/accounts/core/account-detail';
import { AccountSummary } from '@/accounts/core/account-summary';
import { useAccountDetail } from '@/accounts/presentation/core/use-account-detail';
import { tk } from '@/i18n/translations';
import { AppCard } from '@/shared/presentation/components/AppCard';
import { AppText } from '@/shared/presentation/components/AppText';
import { AppLoadingIndicator } from '@/shared/presentation/components/native/AppLoadingIndicator';
import { useLocaleFormatter } from '@/shared/presentation/core/use-local-formatter';
import { useStyles } from '@/shared/theme/core/use-styles';
import { useToday } from '@/shared/today/core/use-today';
import { fontWeight, spacing } from '@/types/theme/design-tokens';
import { Theme } from '@/types/theme/theme';

export type CardLayout = { x: number; y: number; width: number; height: number };

export type AccountCardProps = ViewProps & {
  account: AccountSummary;
  width?: number;
  minHeight?: number;
  onMeasure?: (height: number) => void;
  onPress?: (id: Id, layout: CardLayout) => void;
};

const createStyles = (theme: Theme) =>
  StyleSheet.create({
    header: {
      marginBottom: spacing.lg,
    },
    accountName: {
      ...theme.typography.title,
      color: theme.colors.text,
      marginBottom: spacing.xs,
    },
    lastUpdated: {
      color: theme.colors.secondaryText,
    },
    balanceSection: {
      marginBottom: spacing.lg,
    },
    balanceLabel: {
      ...theme.typography.footnote,
      color: theme.colors.secondaryText,
      marginBottom: spacing.xs,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    balanceAmount: {
      ...theme.typography.largeTitle,
      color: theme.colors.text,
      fontWeight: fontWeight.bold,
    },
    projectedSection: {
      flexDirection: 'row',
      paddingTop: spacing.lg,
      borderTopWidth: 1,
      borderTopColor: theme.colors.separator,
    },
    projectedLabel: {
      ...theme.typography.footnote,
      color: theme.colors.secondaryText,
      marginBottom: spacing.xs,
    },
    projectedAmount: {
      ...theme.typography.title,
      fontWeight: fontWeight.semiBold,
    },
    positiveAmount: {
      color: theme.colors.positive,
    },
    negativeAmount: {
      color: theme.colors.negative,
    },
  });

const transition = SharedTransition.duration(500).springify().damping(20).stiffness(90);

export const AccountCard = ({ account, width = 300, minHeight, onMeasure, style, onPress, ...props }: AccountCardProps) => {
  const { t } = useTranslation();
  const asOf = useToday();
  const { currentLocale, currencyCode } = useLocaleFormatter();
  const styles = useStyles(createStyles);
  const pressableRef = useRef<ViewInstance>(null);
  const variationResult = useAccountDetail(account.id);

  const handlePress = () => {
    if (!onPress) return;
    pressableRef.current?.measureInWindow((x, y, w, h) => {
      onPress(account.id, { x, y, width: w, height: h });
    });
  };

  return (
    <Pressable ref={pressableRef} onPress={handlePress} testID="dashboard-account-card">
      <Animated.View sharedTransitionTag={`tag-${account.id}`} sharedTransitionStyle={transition}>
        <AppCard
          scrollable={'horizontal'}
          cardWidth={width}
          style={[{ minHeight, justifyContent: 'space-between' }, style]}
          {...props}
          onLayout={(event) => onMeasure?.(event.nativeEvent.layout.height)}
        >
          <View style={styles.header}>
            <AppText variant={'defaultSemiBold'} adjustsFontSizeToFit>
              {account.name}
            </AppText>
          </View>

          {variationResult.isLoading && (
            <View style={styles.balanceSection}>
              <AppLoadingIndicator size="small" withBackground={false} />
            </View>
          )}

          {variationResult.isSuccess &&
            (() => {
              const detail = variationResult.value;
              const balance = AmountTone.display(AccountDetail.ownedBalance(detail));
              const projected = AmountTone.display(AccountDetail.ownedProjectedBalance(detail));
              const toneStyle = { positive: styles.positiveAmount, negative: styles.negativeAmount, neutral: undefined };
              return (
                <>
                  <View style={styles.balanceSection}>
                    <AppText variant={'footnote'}>{t(tk.accountCard[AccountDetail.balanceCaption(detail)])}</AppText>
                    <AppText variant={'title'} style={toneStyle[balance.tone]} adjustsFontSizeToFit>
                      {LocalFormatter.currency(balance.amount, currentLocale, currencyCode)}
                    </AppText>
                  </View>

                  <View style={styles.projectedSection}>
                    <View style={{ flex: 1, flexDirection: 'column', alignItems: 'flex-start' }}>
                      <AppText variant={'footnote'}>{t(tk.accountCard.updated)}</AppText>
                      <AppText variant={'default'}>{LocalFormatter.date(detail.lastTransactionDate!, asOf, currentLocale, t)}</AppText>
                    </View>
                    <View style={{ flex: 1, flexDirection: 'column', alignItems: 'flex-end' }}>
                      <AppText variant={'footnote'}>{t(tk.accountCard.projected)}</AppText>
                      <AppText variant={'defaultSemiBold'} style={[styles.projectedAmount, toneStyle[projected.tone]]} adjustsFontSizeToFit>
                        {LocalFormatter.currency(projected.amount, currentLocale, currencyCode)}
                      </AppText>
                    </View>
                  </View>
                </>
              );
            })()}
        </AppCard>
      </Animated.View>
    </Pressable>
  );
};
