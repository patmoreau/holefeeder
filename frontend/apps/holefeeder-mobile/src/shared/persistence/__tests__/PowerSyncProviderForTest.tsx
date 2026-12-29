import { AbstractPowerSyncDatabase } from '@powersync/common';
import { PowerSyncContext } from '@powersync/react';
import React from 'react';
import { AppStorageInMemory } from '@/shared/__tests__/app-storage-in-memory';
import { RepositoryProvider } from '@/shared/repositories/presentation/RepositoryContext';

const storage = AppStorageInMemory();

export const PowerSyncProviderForTest = ({ children, database }: { children: React.ReactNode; database: AbstractPowerSyncDatabase }) => {
  return (
    <PowerSyncContext.Provider value={database}>
      <RepositoryProvider database={database} storage={storage} userId="user-1">
        {children}
      </RepositoryProvider>
    </PowerSyncContext.Provider>
  );
};
