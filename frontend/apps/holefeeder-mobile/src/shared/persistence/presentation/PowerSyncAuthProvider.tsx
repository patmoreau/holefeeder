import { Logger } from '@holefeeder/shared/core';
import { AbstractPowerSyncDatabase } from '@powersync/common';
import { PowerSyncContext } from '@powersync/react-native';
import { createContext, ReactNode, useCallback, useEffect } from 'react';
import { HolefeederConfig } from '@/config/holefeeder-config';
import { useAuth } from '@/shared/auth/core/use-auth';
import { PowerSyncConnector } from '@/shared/persistence/powersync-connector';
import { resyncDatabase } from '@/shared/persistence/resync-database';

const logger = Logger.create('PowerSyncAuthProvider');

export const ResyncContext = createContext<() => Promise<void>>(async () => {});

export const PowerSyncAuthProvider = ({
  children,
  database,
  config,
}: {
  children: ReactNode;
  database: AbstractPowerSyncDatabase;
  config: HolefeederConfig;
}) => {
  const authenticationState = useAuth();

  useEffect(() => {
    if (authenticationState.isLoading && !authenticationState.user) {
      logger.debug('isLoading and no user, returning early');
      return;
    }

    const connect = async () => {
      if (authenticationState.user) {
        logger.warn('user is available, connecting when database is ready...');
        await database.connect(PowerSyncConnector(authenticationState, config));
        logger.warn('user is available, connected to database');
      } else if (!authenticationState.isLoading) {
        logger.info('user is null and isLoading is false, disconnecting...');
        await database.disconnect();
        logger.warn('user is null, disconnected from database');
      }
    };
    connect();
  }, [authenticationState, config, database]);

  const resync = useCallback(
    async () => (authenticationState.user ? resyncDatabase(database, PowerSyncConnector(authenticationState, config)) : undefined),
    [authenticationState, config, database]
  );

  logger.info(`PowerSyncAuthProvider rendering with user: ${authenticationState.user?.sub}`);
  return (
    <PowerSyncContext.Provider value={database}>
      <ResyncContext.Provider value={resync}>{children}</ResyncContext.Provider>
    </PowerSyncContext.Provider>
  );
};
