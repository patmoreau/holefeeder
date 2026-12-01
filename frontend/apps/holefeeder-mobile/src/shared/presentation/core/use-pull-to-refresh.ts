import { useCallback, useContext, useState } from 'react';
import { ResyncContext } from '@/shared/persistence/presentation/PowerSyncAuthProvider';
import { useRefreshToday } from '@/shared/today/core/use-today';

export type PullToRefresh = {
  refresh: () => Promise<void>;
  refreshing: boolean;
};

export const usePullToRefresh = (): PullToRefresh => {
  const refreshToday = useRefreshToday();
  const resync = useContext(ResyncContext);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    refreshToday();
    try {
      await resync();
    } finally {
      setRefreshing(false);
    }
  }, [refreshToday, resync]);

  return { refresh: refresh, refreshing: refreshing };
};
