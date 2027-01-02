import 'react-native-reanimated';
import '@azure/core-asynciterator-polyfill';
import { Id, Logger } from '@holefeeder/shared/core';
import { PowerSyncDatabase } from '@powersync/react-native';
import * as Crypto from 'expo-crypto';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import ErrorBoundary from 'react-native-error-boundary';
import { HolefeederContent } from '@/app/HolefeederContent';
import { HolefeederConfig } from '@/config/holefeeder-config';
import { E2eConfig } from '@/shared/auth/core/e2e-config';
import { useAuth } from '@/shared/auth/core/use-auth';
import { AuthenticationProvider } from '@/shared/auth/presentation/AuthenticationProvider';
import { E2eAuthenticationProvider } from '@/shared/auth/presentation/E2eAuthenticationProvider';
import { BillsDueBadgeProvider } from '@/shared/bills-due-badge/presentation/BillsDueBadgeProvider';
import { BudgetWarningsProvider } from '@/shared/budget-warnings/presentation/BudgetWarningsProvider';
import { loggerFactoryForReactNative } from '@/shared/core/logger/logger-factory-for-react-native';
import { LanguageProvider } from '@/shared/language/presentation/LanguageProvider';
import { NotificationPermissionWithExpoNotifications } from '@/shared/notification-switch/notifications/notification-permission-with-expo-notifications';
import { AppStorage } from '@/shared/persistence/app-storage';
import { AppStorageInMmkv } from '@/shared/persistence/app-storage-in-mmkv';
import { DatabaseFactory } from '@/shared/persistence/db';
import { PowerSyncAuthProvider } from '@/shared/persistence/presentation/PowerSyncAuthProvider';
import { RepositoryProvider } from '@/shared/repositories/presentation/RepositoryContext';
import { ThemeProvider } from '@/shared/theme/presentation/ThemeProvider';
import { TodayProvider } from '@/shared/today/presentation/TodayProvider';
import { CombinedInsightProvider } from '@/statistics/presentation/CombinedInsightProvider';
import { InsightsRangeProvider } from '@/statistics/presentation/InsightsRangeProvider';
import { ProjectionChoicesProvider } from '@/statistics/presentation/ProjectionChoicesProvider';
import { RegistrationProvider } from '@/user-registration/presentation/RegistrationProvider';

Id.setGenerator(Crypto.randomUUID);
Logger.setLoggerFactory(loggerFactoryForReactNative);
const logger = Logger.create('RootLayout');

// E2E builds take their session from a deep link instead of Auth0. The flag is
// stripped from production builds in app.config.ts, so this can only ever pick
// the Auth0 provider there.
const AuthProvider = E2eConfig.isEnabled() ? E2eAuthenticationProvider : AuthenticationProvider;

const appStorage = AppStorageInMmkv();

const notificationPermission = NotificationPermissionWithExpoNotifications();
const alertPermission = NotificationPermissionWithExpoNotifications('alert');

type UserRepositoryProviderProps = {
  children: ReactNode;
  database: PowerSyncDatabase;
  storage: AppStorage;
};

const UserRepositoryProvider = ({ children, database, storage }: UserRepositoryProviderProps) => {
  const { user } = useAuth();

  return (
    <RepositoryProvider database={database} storage={storage} userId={user?.sub ?? ''}>
      {children}
    </RepositoryProvider>
  );
};

const RootLayout = () => {
  const [loading, setLoading] = useState(true);
  const [database, setDatabase] = useState<PowerSyncDatabase | undefined>(undefined);

  const errorHandler = (error: Error, stackTrace: string) => {
    logger.error('Unhandled error', error, stackTrace);
  };

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      let db: PowerSyncDatabase | undefined;
      try {
        logger.warn('Initializing database');
        // The connection lifecycle is owned solely by PowerSyncAuthProvider, which connects with the
        // authenticated connector once a user is available and disconnects when they sign out. Connecting
        // here (previously with a noop connector) started a second, credential-less connection whose
        // disconnected status leaked into the sync settings screen.
        db = await DatabaseFactory.init();
      } catch (error) {
        console.error('Database initialization error:', error);
      } finally {
        logger.warn('Initializing database done');
        if (mounted) {
          setDatabase(db);
          setLoading(false);
        }
      }
    };

    init();
    return () => {
      mounted = false;
    };
  }, []);

  // Parsing on every render handed out a fresh apiConfig object each time, which
  // re-ran the registration check on every render — enough re-checks that the gate
  // noticed registration on its own and skipped the rest of onboarding.
  const config = useMemo(() => HolefeederConfig.parseEnv(), []);
  if (config.isFailure) {
    logger.error('Error parsing config', config.errors);
    return <></>;
  }

  if (loading || !database) {
    return <ActivityIndicator accessibilityRole={'progressbar'} size={'large'} />;
  }

  return (
    <ErrorBoundary onError={errorHandler}>
      <LanguageProvider storage={appStorage}>
        <ThemeProvider storage={appStorage}>
          <TodayProvider>
            <CombinedInsightProvider storage={appStorage}>
              <InsightsRangeProvider storage={appStorage}>
                <ProjectionChoicesProvider storage={appStorage}>
                  <BillsDueBadgeProvider storage={appStorage} permission={notificationPermission}>
                    <BudgetWarningsProvider storage={appStorage} permission={alertPermission}>
                      <AuthProvider config={config.value.authConfig} storage={appStorage}>
                        <PowerSyncAuthProvider database={database} config={config.value}>
                          <UserRepositoryProvider database={database} storage={appStorage}>
                            <RegistrationProvider apiConfig={config.value.apiConfig} storage={appStorage}>
                              <HolefeederContent />
                            </RegistrationProvider>
                          </UserRepositoryProvider>
                        </PowerSyncAuthProvider>
                      </AuthProvider>
                    </BudgetWarningsProvider>
                  </BillsDueBadgeProvider>
                </ProjectionChoicesProvider>
              </InsightsRangeProvider>
            </CombinedInsightProvider>
          </TodayProvider>
        </ThemeProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
};

export default RootLayout;
