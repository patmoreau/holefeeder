import { AuthenticationState, buildUrl } from '@holefeeder/shared/core';
import { FetchForTest, aFetchRequest, aFetchResponse, anAuthenticationState, aUser } from '@holefeeder/shared/testkit';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { AppStorageInMemory } from '@/shared/__tests__/app-storage-in-memory';
import { anApiConfig } from '@/shared/api/__tests__/api-config-for-test';
import { AuthenticationContext } from '@/shared/auth/presentation/AuthenticationProvider';
import { RegistrationStatuses } from '@/user-registration/core/registration-status';
import { useRegistrationStatus } from '@/user-registration/presentation/core/use-registration-status';

describe('useRegistrationStatus', () => {
  const apiConfig = anApiConfig();
  const url = buildUrl(apiConfig.url, '/api/v2/users/me');

  const REGISTERED_USER_KEY = 'registration_registered_user';

  let fetchForTest: FetchForTest;
  let storage: AppStorageInMemory;

  const createHook = async (authenticationState: AuthenticationState) =>
    renderHook(() => useRegistrationStatus(apiConfig, storage), {
      wrapper: ({ children }: { children: React.ReactNode }) => (
        <AuthenticationContext.Provider value={authenticationState}>{children}</AuthenticationContext.Provider>
      ),
    });

  const respondWith = (status: number, body: unknown = {}) => {
    const serialized = JSON.stringify(body);
    const headers = new Headers();
    headers.append('Content-Type', 'application/json');
    headers.append('Content-Length', serialized.length.toString());
    fetchForTest.simulate({
      request: aFetchRequest({ url, matchHeaders: false }),
      response: aFetchResponse({ body: serialized, status: status, ok: status < 400, headers: headers }),
    });
  };

  beforeEach(() => {
    fetchForTest = FetchForTest();
    storage = AppStorageInMemory();
  });

  afterEach(() => {
    fetchForTest.restore();
  });

  it('reports a known caller as registered', async () => {
    respondWith(200, { id: 'c4b9e2a1-7d63-4f58-92ac-1e0d5b8f3a70' });

    const { result } = await createHook(anAuthenticationState());

    await waitFor(() => expect(result.current.status).not.toBeLoading());
    expect(result.current.status).toBeSuccessWithValue(RegistrationStatuses.registered);
  });

  it('reports an unknown caller as not registered', async () => {
    respondWith(404);

    const { result } = await createHook(anAuthenticationState());

    await waitFor(() => expect(result.current.status).not.toBeLoading());
    expect(result.current.status).toBeSuccessWithValue(RegistrationStatuses.notRegistered);
  });

  it('fails rather than guessing when the server errors', async () => {
    respondWith(500);

    const { result } = await createHook(anAuthenticationState());

    await waitFor(() => expect(result.current.status).not.toBeLoading());
    expect(result.current.status.isFailure).toBe(true);
  });

  it('stays loading while there is no signed-in user', async () => {
    respondWith(200, { id: 'c4b9e2a1-7d63-4f58-92ac-1e0d5b8f3a70' });

    const { result } = await createHook(anAuthenticationState({ user: undefined }));

    expect(result.current.status).toBeLoading();
  });

  it('asks again when rechecked', async () => {
    respondWith(500);

    const { result } = await createHook(anAuthenticationState());

    await waitFor(() => expect(result.current.status).not.toBeLoading());
    expect(result.current.status.isFailure).toBe(true);

    respondWith(200, { id: 'c4b9e2a1-7d63-4f58-92ac-1e0d5b8f3a70' });
    await act(async () => {
      result.current.recheck();
    });

    await waitFor(() => expect(result.current.status).not.toBeLoading());
    expect(result.current.status).toBeSuccessWithValue(RegistrationStatuses.registered);
  });

  describe('when offline', () => {
    const user = aUser();
    const signedIn = () => anAuthenticationState({ user: user });

    it('remembers a caller the server reports as registered', async () => {
      respondWith(200, { id: 'c4b9e2a1-7d63-4f58-92ac-1e0d5b8f3a70' });

      const { result } = await createHook(signedIn());

      await waitFor(() => expect(result.current.status).not.toBeLoading());
      expect(storage.getString(REGISTERED_USER_KEY)).toBe(user.sub);
    });

    it('reports a remembered caller as registered before the server answers', async () => {
      storage.setString(REGISTERED_USER_KEY, user.sub);
      respondWith(200, { id: 'c4b9e2a1-7d63-4f58-92ac-1e0d5b8f3a70' });

      const { result } = await createHook(signedIn());

      expect(result.current.status).toBeSuccessWithValue(RegistrationStatuses.registered);
    });

    it('keeps a remembered caller registered when the server errors', async () => {
      storage.setString(REGISTERED_USER_KEY, user.sub);
      respondWith(500);
      const fetched = jest.spyOn(globalThis, 'fetch');

      const { result } = await createHook(signedIn());

      await waitFor(() => expect(fetched).toHaveBeenCalled());
      await act(async () => {});
      expect(result.current.status).toBeSuccessWithValue(RegistrationStatuses.registered);
    });

    it('keeps a remembered caller registered when the server cannot be reached', async () => {
      storage.setString(REGISTERED_USER_KEY, user.sub);
      fetchForTest.simulate({ request: aFetchRequest({ url, matchHeaders: false }), response: new TypeError('Network request failed') });
      const fetched = jest.spyOn(globalThis, 'fetch');

      const { result } = await createHook(signedIn());

      await waitFor(() => expect(fetched).toHaveBeenCalled());
      await act(async () => {});
      expect(result.current.status).toBeSuccessWithValue(RegistrationStatuses.registered);
    });

    it('forgets a remembered caller the server no longer knows', async () => {
      storage.setString(REGISTERED_USER_KEY, user.sub);
      respondWith(404);

      const { result } = await createHook(signedIn());

      await waitFor(() => expect(result.current.status).toBeSuccessWithValue(RegistrationStatuses.notRegistered));
      expect(storage.getString(REGISTERED_USER_KEY)).toBeUndefined();
    });

    it('does not lend one caller the status remembered for another', async () => {
      storage.setString(REGISTERED_USER_KEY, 'auth0|someone-else');
      respondWith(500);

      const { result } = await createHook(signedIn());

      await waitFor(() => expect(result.current.status).not.toBeLoading());
      expect(result.current.status.isFailure).toBe(true);
    });

    it('does not remember a caller who is not registered', async () => {
      respondWith(404);

      const { result } = await createHook(signedIn());

      await waitFor(() => expect(result.current.status).not.toBeLoading());
      expect(storage.getString(REGISTERED_USER_KEY)).toBeUndefined();
    });
  });
});
