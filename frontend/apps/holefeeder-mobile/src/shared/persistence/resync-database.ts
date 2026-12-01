import { Logger } from '@holefeeder/shared/core';
import type { AbstractPowerSyncDatabase, PowerSyncBackendConnector } from '@powersync/common';

const logger = Logger.create('resync-database');

export type ResyncableDatabase = Pick<AbstractPowerSyncDatabase, 'connect' | 'waitForStatus'>;

export const resyncDatabase = async (
  database: ResyncableDatabase,
  connector: PowerSyncBackendConnector,
  timeoutMs: number = 10_000
): Promise<void> => {
  const startedAt = Date.now();
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), timeoutMs);

  try {
    await database.connect(connector);
    await database.waitForStatus(
      (status) => (status.lastSyncedAt?.getTime() ?? 0) >= startedAt && !status.dataFlowStatus.downloading,
      timeout.signal
    );
  } catch (error) {
    logger.warn('Resync failed', error);
  } finally {
    clearTimeout(timer);
  }
};
