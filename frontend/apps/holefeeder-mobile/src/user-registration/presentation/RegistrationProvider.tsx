import React, { createContext, useContext } from 'react';
import { ApiConfig } from '@/shared/api/api-config';
import { AppStorage } from '@/shared/persistence/app-storage';
import { RegisterUserState, useRegisterUser } from '@/user-registration/presentation/core/use-register-user';
import { RegistrationState, useRegistrationStatus } from '@/user-registration/presentation/core/use-registration-status';

export type Registration = RegistrationState & RegisterUserState;

export const RegistrationContext = createContext<Registration | undefined>(undefined);

// The gate reads the registration status and the onboarding screen changes it, so
// the two need the same instance rather than a hook call each.
export const RegistrationProvider = ({
  children,
  apiConfig,
  storage,
}: {
  children: React.ReactNode;
  apiConfig: ApiConfig;
  storage: AppStorage;
}) => {
  const status = useRegistrationStatus(apiConfig, storage);
  const registration = useRegisterUser(apiConfig);
  const value = { ...status, ...registration };

  return <RegistrationContext.Provider value={value}>{children}</RegistrationContext.Provider>;
};

export const useRegistration = (): Registration => {
  const context = useContext(RegistrationContext);
  if (!context) {
    throw new Error('useRegistration must be used within a RegistrationProvider');
  }
  return context;
};
