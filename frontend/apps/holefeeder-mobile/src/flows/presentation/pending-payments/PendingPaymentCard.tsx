import { LocalFormatter } from '@holefeeder/shared/core';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { DiscardPendingPaymentUseCase } from '@/flows/core/pending-payments/discard/discard-pending-payment-use-case';
import { PendingPayment } from '@/flows/core/pending-payments/pending-payment';
import { tk } from '@/i18n/translations';
import { AppButton } from '@/shared/presentation/components/native/AppButton';
import { AppColumn } from '@/shared/presentation/components/native/AppColumn';
import { AppIcon } from '@/shared/presentation/components/native/AppIcon';
import { AppListItem } from '@/shared/presentation/components/native/AppListItem';
import { AppSwipeActions } from '@/shared/presentation/components/native/AppSwipeActions';
import { AppText } from '@/shared/presentation/components/native/AppText';
import { AppIconMap } from '@/shared/presentation/core/app-icon-map';
import { showAlert } from '@/shared/presentation/core/show-alert';
import { useLocaleFormatter } from '@/shared/presentation/core/use-local-formatter';
import { useRepositories } from '@/shared/repositories/core/use-repositories';
import { useToday } from '@/shared/today/core/use-today';

export const PendingPaymentCard = ({ payment }: { payment: PendingPayment }) => {
  const { t } = useTranslation();
  const { pendingPaymentRepository } = useRepositories();
  const { currentLocale, currencyCode } = useLocaleFormatter();
  const asOf = useToday();
  const { showDeleteAlert } = showAlert(t);
  const merchant = payment.merchant || t(tk.pendingPayments.unknownMerchant);

  const handleDiscard = () =>
    showDeleteAlert(merchant, {
      onConfirm: () => {
        DiscardPendingPaymentUseCase(pendingPaymentRepository).execute(payment.id);
      },
    });

  return (
    <AppListItem
      testID="pending-payment-card"
      onPress={() => router.push({ pathname: '/(app)/Purchase', params: { pendingPaymentId: payment.id } })}
    >
      <AppListItem.Leading>
        <AppIcon name={AppIconMap.account.ios} size={20} />
      </AppListItem.Leading>
      <AppListItem.Trailing>
        <AppColumn alignment={'end'}>
          <AppText variant={'default'}>
            {payment.amount === undefined
              ? t(tk.pendingPayments.missingAmount)
              : LocalFormatter.currency(payment.amount, currentLocale, currencyCode)}
          </AppText>
          <AppText variant={'footnote'}>{LocalFormatter.date(payment.date, asOf, currentLocale, t)}</AppText>
        </AppColumn>
      </AppListItem.Trailing>
      <AppSwipeActions>
        <AppText variant={'defaultSemiBold'} numberOfLines={1}>
          {merchant}
        </AppText>
        <AppSwipeActions.Actions edge="trailing" allowsFullSwipe={false}>
          <AppButton variant="destructive" label={t(tk.swipeableActions.delete)} icon={AppIconMap.delete} onPress={handleDiscard} />
        </AppSwipeActions.Actions>
      </AppSwipeActions>
      <AppListItem.Supporting>
        <AppText variant={'footnote'} numberOfLines={1}>
          {payment.card}
        </AppText>
      </AppListItem.Supporting>
    </AppListItem>
  );
};
