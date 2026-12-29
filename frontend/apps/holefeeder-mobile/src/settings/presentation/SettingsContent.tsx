import { useState } from 'react';
import { Platform } from 'react-native';
import { AboutSection } from '@/settings/presentation/AboutSection';
import { ApplePaySection } from '@/settings/presentation/ApplePaySection';
import { DisplaySection } from '@/settings/presentation/DisplaySection';
import { HolefeederSection } from '@/settings/presentation/HolefeederSection';
import { LogoutSection } from '@/settings/presentation/LogoutSection';
import { NotificationsSection } from '@/settings/presentation/NotificationsSection';
import { ProfileSection } from '@/settings/presentation/ProfileSection';
import { SyncSection } from '@/settings/presentation/SyncSection';
import TestComponentsScreen from '@/settings/presentation/test/TestComponentsScreen';
import { TestSection } from '@/settings/presentation/TestSection';
import { AppForm } from '@/shared/presentation/components/native/AppForm';

export const SettingsContent = () => {
  const [show, setShow] = useState(false);
  return (
    <>
      <AppForm>
        <ProfileSection />
        <HolefeederSection />
        <DisplaySection />
        <NotificationsSection />
        {Platform.OS === 'ios' && <ApplePaySection />}
        {__DEV__ && <TestSection show={show} setShow={setShow} />}
        <SyncSection />
        <AboutSection />
        <LogoutSection />
      </AppForm>
      <TestComponentsScreen show={show} setShow={setShow} />
    </>
  );
};
