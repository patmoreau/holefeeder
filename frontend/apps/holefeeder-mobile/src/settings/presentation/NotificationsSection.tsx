import { useTranslation } from 'react-i18next';
import { tk } from '@/i18n/translations';
import { useBillsDueBadge } from '@/shared/bills-due-badge/core/use-bills-due-badge';
import { useBudgetWarnings } from '@/shared/budget-warnings/core/use-budget-warnings';
import { AppFieldSection } from '@/shared/presentation/components/native/AppFieldSection';
import { AppIconMap } from '@/shared/presentation/core/app-icon-map';
import { NotificationSwitchField } from './NotificationSwitchField';

export function NotificationsSection() {
  const { t } = useTranslation();
  const billsDueBadge = useBillsDueBadge();
  const budgetWarnings = useBudgetWarnings();

  return (
    <AppFieldSection title={t(tk.notificationsSection.title)}>
      <NotificationSwitchField
        state={billsDueBadge}
        icon={AppIconMap.billsDueBadge}
        label={t(tk.notificationsSection.billsDueBadge)}
        note={t(tk.notificationsSection.billsDueBadgeFooter)}
        deniedNote={t(tk.notificationsSection.billsDueBadgeDenied)}
        testID="settings-bills-due-badge"
      />
      <NotificationSwitchField
        state={budgetWarnings}
        icon={AppIconMap.budgetWarnings}
        label={t(tk.notificationsSection.budgetWarnings)}
        note={t(tk.notificationsSection.budgetWarningsFooter)}
        deniedNote={t(tk.notificationsSection.budgetWarningsDenied)}
        testID="settings-budget-warnings"
      />
    </AppFieldSection>
  );
}
