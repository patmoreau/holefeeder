import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';
import { usePaymentAlerts } from '@/flows/presentation/apple-pay-setup/core/use-payment-alerts';
import { tk } from '@/i18n/translations';
import { NotificationPermissionStatuses } from '@/shared/notification-switch/core/notification-permission';
import { NotificationPermissionWithExpoNotifications } from '@/shared/notification-switch/notifications/notification-permission-with-expo-notifications';
import { AppScreen } from '@/shared/presentation/AppScreen';
import { AppButtonVariant } from '@/shared/presentation/components/AppButtonVariant';
import { AppButton } from '@/shared/presentation/components/native/AppButton';
import { AppFieldGroup } from '@/shared/presentation/components/native/AppFieldGroup';
import { AppFieldSection } from '@/shared/presentation/components/native/AppFieldSection';
import { AppNative } from '@/shared/presentation/components/native/AppNative';
import { AppText } from '@/shared/presentation/components/native/AppText';

const permission = NotificationPermissionWithExpoNotifications('alert');

const STEPS = [
  tk.applePaySetup.steps.library,
  tk.applePaySetup.steps.create,
  tk.applePaySetup.steps.trigger,
  tk.applePaySetup.steps.options,
  tk.applePaySetup.steps.action,
  tk.applePaySetup.steps.amount,
  tk.applePaySetup.steps.others,
  tk.applePaySetup.steps.permission,
];

const PaymentAlertsSection = () => {
  const { t } = useTranslation();
  const { status, allow, openSettings } = usePaymentAlerts(permission);

  return (
    <AppFieldSection title={t(tk.applePaySetup.alertsTitle)}>
      {status === NotificationPermissionStatuses.granted && <AppText>{t(tk.applePaySetup.alertsAllowed)}</AppText>}
      {status === NotificationPermissionStatuses.undetermined && (
        <>
          <AppText>{t(tk.applePaySetup.alertsUndetermined)}</AppText>
          <AppButton
            label={t(tk.applePaySetup.alertsAllow)}
            variant={AppButtonVariant.link}
            onPress={allow}
            testID="apple-pay-allow-notifications"
          />
        </>
      )}
      {status === NotificationPermissionStatuses.denied && (
        <>
          <AppText>{t(tk.applePaySetup.alertsDenied)}</AppText>
          <AppButton label={t(tk.applePaySetup.openSettings)} variant={AppButtonVariant.link} onPress={openSettings} />
        </>
      )}
    </AppFieldSection>
  );
};

const ApplePaySetupScreen = () => {
  const { t } = useTranslation();

  return (
    <AppScreen testID="apple-pay-setup-screen">
      <AppNative style={{ flex: 1 }}>
        <AppFieldGroup>
          <AppFieldSection>
            <AppText>{t(tk.applePaySetup.intro)}</AppText>
          </AppFieldSection>
          <AppFieldSection title={t(tk.applePaySetup.stepsTitle)}>
            {STEPS.map((step, index) => (
              <AppText key={step}>{`${index + 1}. ${t(step)}`}</AppText>
            ))}
            <AppButton
              label={t(tk.applePaySetup.open)}
              variant={AppButtonVariant.link}
              onPress={() => Linking.openURL('shortcuts://')}
              testID="apple-pay-open-shortcuts"
            />
          </AppFieldSection>
          <PaymentAlertsSection />
        </AppFieldGroup>
      </AppNative>
    </AppScreen>
  );
};

export default ApplePaySetupScreen;
