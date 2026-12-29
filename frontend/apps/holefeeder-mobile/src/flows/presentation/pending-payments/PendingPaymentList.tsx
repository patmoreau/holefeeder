import { useTranslation } from 'react-i18next';
import { usePendingPayments } from '@/flows/presentation/pending-payments/core/use-pending-payments';
import { PendingPaymentCard } from '@/flows/presentation/pending-payments/PendingPaymentCard';
import { tk } from '@/i18n/translations';
import { AppFieldSection } from '@/shared/presentation/components/native/AppFieldSection';
import { AppListForEach } from '@/shared/presentation/components/native/AppListForEach';
import { AppListSectionTitle } from '@/shared/presentation/components/native/AppListSectionTitle';

export const PendingPaymentList = () => {
  const { t } = useTranslation();
  const payments = usePendingPayments();

  if (!payments.isSuccess || payments.value.length === 0) return null;

  return (
    <>
      <AppListSectionTitle title={t(tk.pendingPayments.title)} />
      <AppFieldSection>
        <AppListForEach data={payments.value} keyExtractor={(payment) => payment.id}>
          {({ item }) => <PendingPaymentCard payment={item} />}
        </AppListForEach>
      </AppFieldSection>
    </>
  );
};
