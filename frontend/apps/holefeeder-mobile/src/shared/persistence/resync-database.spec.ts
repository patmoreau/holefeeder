import type { PowerSyncBackendConnector, SyncStatus } from '@powersync/common';
import { resyncDatabase, type ResyncableDatabase } from '@/shared/persistence/resync-database';

type Status = Pick<SyncStatus, 'lastSyncedAt' | 'dataFlowStatus'>;

const DatabaseFake = (initial: Status) => {
  let current = initial;
  const listeners: ((status: Status) => void)[] = [];
  const connectors: PowerSyncBackendConnector[] = [];
  let failure: Error | undefined;

  const database: ResyncableDatabase = {
    connect: async (connector) => {
      if (failure) throw failure;
      connectors.push(connector as PowerSyncBackendConnector);
    },
    waitForStatus: (predicate, signal) =>
      new Promise<void>((resolve) => {
        if (predicate(current as SyncStatus)) return resolve();
        const listener = (status: Status) => {
          if (predicate(status as SyncStatus)) resolve();
        };
        listeners.push(listener);
        signal?.addEventListener('abort', () => resolve());
      }),
  };

  return {
    database,
    connectors,
    failConnect: (error: Error) => (failure = error),
    emit: (status: Status) => {
      current = status;
      listeners.forEach((listener) => listener(status));
    },
  };
};

const synced = (at: Date, downloading = false): Status => ({
  lastSyncedAt: at,
  dataFlowStatus: { downloading, uploading: false },
});

const connector: PowerSyncBackendConnector = {
  fetchCredentials: async () => null,
  uploadData: async () => {},
};

describe('resyncDatabase', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 1, 9, 0, 0));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const track = (promise: Promise<void>) => {
    const state = { done: false };
    promise.then(() => (state.done = true));
    return state;
  };

  it('reconnects with the connector', async () => {
    const fake = DatabaseFake(synced(new Date(2026, 11, 1, 8, 0, 0)));

    const resync = resyncDatabase(fake.database, connector);
    await jest.advanceTimersByTimeAsync(0);

    expect(fake.connectors).toEqual([connector]);
    fake.emit(synced(new Date()));
    await resync;
  });

  it('resolves once a sync completes after the pull', async () => {
    const fake = DatabaseFake(synced(new Date(2026, 11, 1, 8, 0, 0)));

    const state = track(resyncDatabase(fake.database, connector));
    await jest.advanceTimersByTimeAsync(0);
    expect(state.done).toBe(false);

    fake.emit(synced(new Date()));
    await jest.advanceTimersByTimeAsync(0);

    expect(state.done).toBe(true);
  });

  it('waits while the sync is still downloading', async () => {
    const fake = DatabaseFake(synced(new Date(2026, 11, 1, 8, 0, 0)));

    const state = track(resyncDatabase(fake.database, connector));
    fake.emit(synced(new Date(), true));
    await jest.advanceTimersByTimeAsync(0);

    expect(state.done).toBe(false);
  });

  it('gives up after the timeout when no sync comes', async () => {
    const fake = DatabaseFake(synced(new Date(2026, 11, 1, 8, 0, 0)));

    const state = track(resyncDatabase(fake.database, connector, 10_000));
    await jest.advanceTimersByTimeAsync(9_999);
    expect(state.done).toBe(false);

    await jest.advanceTimersByTimeAsync(1);

    expect(state.done).toBe(true);
  });

  it('resolves when the connection fails', async () => {
    const fake = DatabaseFake(synced(new Date(2026, 11, 1, 8, 0, 0)));
    fake.failConnect(new Error('offline'));

    await expect(resyncDatabase(fake.database, connector)).resolves.toBeUndefined();
  });
});
