import { useTranslation } from 'react-i18next';
import { tk } from '@/i18n/translations';
import { NotificationSwitch } from '@/shared/notification-switch/core/notification-switch';
import { AppButtonVariant } from '@/shared/presentation/components/AppButtonVariant';
import { AppButton } from '@/shared/presentation/components/native/AppButton';
import { AppColumn } from '@/shared/presentation/components/native/AppColumn';
import { AppField } from '@/shared/presentation/components/native/AppField';
import { AppFieldSectionFooter } from '@/shared/presentation/components/native/AppFieldSectionFooter';
import { AppSwitch } from '@/shared/presentation/components/native/AppSwitch';
import { AppText } from '@/shared/presentation/components/native/AppText';
import { AppIconMap } from '@/shared/presentation/core/app-icon-map';

type Props = {
  state: NotificationSwitch;
  icon: (typeof AppIconMap)[keyof typeof AppIconMap];
  label: string;
  note: string;
  deniedNote: string;
  testID: string;
};

export const NotificationSwitchField = ({ state, icon, label, note, deniedNote, testID }: Props) => {
  const { t } = useTranslation();
  const { enabled, denied, setEnabled, openSettings } = state;

  return (
    <>
      <AppField label={label} icon={icon}>
        <AppSwitch value={enabled} onChange={setEnabled} testID={`${testID}-toggle`} />
      </AppField>
      <AppFieldSectionFooter>
        {denied ? (
          <AppColumn alignment="start">
            <AppText variant="footnote">{deniedNote}</AppText>
            <AppButton
              label={t(tk.notificationsSection.openSettings)}
              variant={AppButtonVariant.link}
              onPress={openSettings}
              testID={`${testID}-open-settings`}
            />
          </AppColumn>
        ) : (
          <AppText variant="footnote">{note}</AppText>
        )}
      </AppFieldSectionFooter>
    </>
  );
};
