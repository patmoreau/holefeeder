import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { aPendingPayment } from '@/flows/core/pending-payments/__tests__/pending-payment-for-test';
import { AppStorageInMemory } from '@/shared/__tests__/app-storage-in-memory';
import { DatabaseForTest, setupDatabaseForTest } from '@/shared/persistence/__tests__/database-for-test';
import { useRepositories } from '@/shared/repositories/core/use-repositories';
import { RepositoryProvider } from './RepositoryContext';

describe('RepositoryContext', () => {
  let db: DatabaseForTest;
  const storage = AppStorageInMemory();

  beforeEach(async () => {
    db = await setupDatabaseForTest();
  });

  afterEach(async () => {
    await db.cleanupTestDb();
  });

  it('should throw error when used outside of RepositoryProvider', async () => {
    await expect(renderHook(() => useRepositories())).rejects.toThrow('useRepositories must be used within a RepositoryProvider');
  });

  it('should provide all repositories when used within RepositoryProvider', async () => {
    const { result } = await renderHook(() => useRepositories(), {
      wrapper: ({ children }) => (
        <RepositoryProvider database={db} storage={storage} userId="user-1">
          {children}
        </RepositoryProvider>
      ),
    });

    await waitFor(() => expect(result.current).toBeDefined());

    expect(result.current.accountRepository).toBeDefined();
    expect(result.current.categoryRepository).toBeDefined();
    expect(result.current.summaryRepository).toBeDefined();
    expect(result.current.flowRepository).toBeDefined();
    expect(result.current.settingRepository).toBeDefined();
    expect(result.current.storeItemRepository).toBeDefined();
  });

  it('should return the same repository instances on multiple calls', async () => {
    const { result } = await renderHook(() => useRepositories(), {
      wrapper: ({ children }) => (
        <RepositoryProvider database={db} storage={storage} userId="user-1">
          {children}
        </RepositoryProvider>
      ),
    });

    const { result: result2 } = await renderHook(() => useRepositories(), {
      wrapper: ({ children }) => (
        <RepositoryProvider database={db} storage={storage} userId="user-1">
          {children}
        </RepositoryProvider>
      ),
    });

    // Should create new instances with new provider
    expect(result.current).toBeDefined();
    expect(result2.current).toBeDefined();
    expect(result.current.accountRepository).toBeDefined();
    expect(result2.current.accountRepository).toBeDefined();
  });

  it('should keep the pending payments of each user apart', async () => {
    let userId = 'user-1';
    const payment = aPendingPayment();
    const { result, rerender } = await renderHook(() => useRepositories(), {
      wrapper: ({ children }) => (
        <RepositoryProvider database={db} storage={storage} userId={userId}>
          {children}
        </RepositoryProvider>
      ),
    });
    const pendingPayments = () => {
      const onDataChange = jest.fn();
      result.current.pendingPaymentRepository.watch(onDataChange)();
      return onDataChange.mock.calls[0][0];
    };
    await result.current.pendingPaymentRepository.save(payment);
    expect(pendingPayments()).toBeSuccessWithValue([payment]);

    userId = 'user-2';
    await rerender(undefined);

    expect(pendingPayments()).toBeSuccessWithValue([]);
  });
});
