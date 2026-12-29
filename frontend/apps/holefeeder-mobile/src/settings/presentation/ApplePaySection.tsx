import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { tk } from '@/i18n/translations';
import { AppFieldLink } from '@/shared/presentation/components/native/AppFieldLink';
import { AppFieldSection } from '@/shared/presentation/components/native/AppFieldSection';
import { AppIconMap } from '@/shared/presentation/core/app-icon-map';

export function ApplePaySection() {
  const { t } = useTranslation();

  return (
    <AppFieldSection title={t(tk.applePaySetup.title)}>
      <AppFieldLink
        label={t(tk.applePaySetup.link)}
        icon={AppIconMap.account}
        onPress={() => router.push('/(app)/ApplePaySetup')}
        testID="settings-apple-pay"
      />
    </AppFieldSection>
  );
}
