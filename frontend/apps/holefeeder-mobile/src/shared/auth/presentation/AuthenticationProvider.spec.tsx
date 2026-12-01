import { aTokenInfo, aUser } from '@holefeeder/shared/testkit';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { AppStorageInMemory } from '@/shared/__tests__/app-storage-in-memory';
import { anAuth0Error, Auth0ForTest } from '@/shared/auth/__tests__/Auth0ForTest';
import { AuthConfig } from '@/shared/auth/core/auth-config';
import { useAuth } from '@/shared/auth/core/use-auth';
import { AuthenticationProvider } from '@/shared/auth/presentation/AuthenticationProvider';
import { DatabaseFactory } from '@/shared/persistence/db';

const SIGNED_IN_USER_KEY = 'auth_signed_in_user';

const config: AuthConfig = {
  domain: 'holefeeder.auth0.test',
  clientId: 'client-id',
  audience: 'https://api.holefeeder.test',
  redirectUri: 'holefeeder://callback',
  logoutRedirectUri: 'holefeeder://logout',
  scope: 'openid profile email offline_access',
};

describe('AuthenticationProvider', () => {
  const user = aUser();
  let storage: AppStorageInMemory;
  let disconnectAndClear: jest.Mock;

  beforeEach(() => {
    storage = AppStorageInMemory();
    disconnectAndClear = jest.fn().mockResolvedValue(undefined);
    jest.spyOn(DatabaseFactory, 'instance').mockReturnValue({ disconnectAndClear: disconnectAndClear } as never);
  });

  afterEach(() => jest.restoreAllMocks());

  const createHook = async (auth0: Auth0ForTest) =>
    await waitFor(() =>
      renderHook(() => useAuth(), {
        wrapper: ({ children }: { children: React.ReactNode }) => (
          <auth0.Provider>
            <AuthenticationProvider config={config} storage={storage}>
              {children}
            </AuthenticationProvider>
          </auth0.Provider>
        ),
      })
    );

  const rememberSignedIn = () => storage.setString(SIGNED_IN_USER_KEY, JSON.stringify(user));

  describe('at launch', () => {
    it('should expose the user Auth0 restored and remember them', async () => {
      const { result } = await createHook(Auth0ForTest({ user: user }));

      expect(result.current.user).toEqual(user);
      await waitFor(() => expect(JSON.parse(storage.getString(SIGNED_IN_USER_KEY) ?? 'null')).toEqual(user));
    });

    it('should be signed out when the device holds no session', async () => {
      rememberSignedIn();

      const { result } = await createHook(Auth0ForTest());

      expect(result.current.user).toBeUndefined();
      await waitFor(() => expect(storage.getString(SIGNED_IN_USER_KEY)).toBeUndefined());
    });

    it('should stay signed in when the session could not be renewed for a passing reason', async () => {
      rememberSignedIn();

      const { result } = await createHook(Auth0ForTest({ error: anAuth0Error('a0.network_error', 'UNKNOWN_ERROR') }));

      expect(result.current.user).toEqual(user);
    });

    it('should be signed out after a passing failure when nobody was signed in', async () => {
      const { result } = await createHook(Auth0ForTest({ error: anAuth0Error('a0.network_error', 'UNKNOWN_ERROR') }));

      expect(result.current.user).toBeUndefined();
    });

    it('should sign out when Auth0 refused the session', async () => {
      rememberSignedIn();
      const auth0 = Auth0ForTest({ error: anAuth0Error('invalid_grant', 'RENEW_FAILED') });

      const { result } = await createHook(auth0);

      expect(result.current.user).toBeUndefined();
      await waitFor(() => expect(disconnectAndClear).toHaveBeenCalled());
      expect(auth0.clearCredentials).toHaveBeenCalled();
      expect(storage.getString(SIGNED_IN_USER_KEY)).toBeUndefined();
    });

    it('should be loading while Auth0 restores the session', async () => {
      const { result } = await createHook(Auth0ForTest({ isLoading: true }));

      expect(result.current.isLoading).toBe(true);
    });
  });

  describe('getToken', () => {
    it('should hand out a token that stays valid for at least a minute', async () => {
      const token = aTokenInfo();
      const auth0 = Auth0ForTest({ user: user });
      auth0.renewsWith(user, token);
      const { result } = await createHook(auth0);

      const actual = await result.current.getToken();

      expect(actual).toEqual(token);
      expect(auth0.getCredentials).toHaveBeenCalledWith(undefined, 60);
    });

    it('should bring back the session Auth0 could not renew at launch', async () => {
      rememberSignedIn();
      const signedIn = aUser({ sub: user.sub });
      const auth0 = Auth0ForTest({ error: anAuth0Error('a0.network_error', 'UNKNOWN_ERROR') });
      auth0.renewsWith(signedIn, aTokenInfo());
      const { result } = await createHook(auth0);

      await act(async () => {
        await result.current.getToken();
      });

      expect(result.current.user).toEqual(signedIn);
    });

    it('should keep the session when renewal fails for a passing reason', async () => {
      const auth0 = Auth0ForTest({ user: user });
      auth0.failsRenewalWith(anAuth0Error('a0.network_error', 'UNKNOWN_ERROR'));
      const { result } = await createHook(auth0);

      await act(async () => {
        await expect(result.current.getToken()).rejects.toThrow();
      });

      expect(result.current.user).toEqual(user);
      expect(auth0.clearCredentials).not.toHaveBeenCalled();
      expect(disconnectAndClear).not.toHaveBeenCalled();
    });

    it('should sign out when Auth0 refuses to renew the session', async () => {
      const auth0 = Auth0ForTest({ user: user });
      auth0.failsRenewalWith(anAuth0Error('invalid_grant', 'RENEW_FAILED'));
      const { result } = await createHook(auth0);

      await act(async () => {
        await expect(result.current.getToken()).resolves.toBeUndefined();
      });

      await waitFor(() => expect(result.current.user).toBeUndefined());
      expect(auth0.clearCredentials).toHaveBeenCalled();
      expect(disconnectAndClear).toHaveBeenCalled();
      expect(storage.getString(SIGNED_IN_USER_KEY)).toBeUndefined();
    });
  });

  describe('logout', () => {
    it('should end the Auth0 session, then clear the local data', async () => {
      const auth0 = Auth0ForTest({ user: user });
      const { result } = await createHook(auth0);

      await act(async () => {
        await result.current.logout();
      });

      expect(auth0.clearSession).toHaveBeenCalledWith({ returnToUrl: config.logoutRedirectUri }, { customScheme: 'holefeeder' });
      expect(disconnectAndClear).toHaveBeenCalled();
      expect(result.current.user).toBeUndefined();
      expect(storage.getString(SIGNED_IN_USER_KEY)).toBeUndefined();
    });

    it('should keep everything when the user backs out of signing out', async () => {
      const auth0 = Auth0ForTest({ user: user });
      auth0.failsSessionClearingWith(anAuth0Error('USER_CANCELLED'));
      const { result } = await createHook(auth0);

      await act(async () => {
        await result.current.logout();
      });

      expect(disconnectAndClear).not.toHaveBeenCalled();
      expect(auth0.clearCredentials).not.toHaveBeenCalled();
      expect(result.current.user).toEqual(user);
    });

    it('should still sign out on the device when ending the Auth0 session fails', async () => {
      const auth0 = Auth0ForTest({ user: user });
      auth0.failsSessionClearingWith(anAuth0Error('a0.network_error', 'UNKNOWN_ERROR'));
      const { result } = await createHook(auth0);

      await act(async () => {
        await result.current.logout();
      });

      expect(auth0.clearCredentials).toHaveBeenCalled();
      expect(disconnectAndClear).toHaveBeenCalled();
      expect(result.current.user).toBeUndefined();
      expect(storage.getString(SIGNED_IN_USER_KEY)).toBeUndefined();
    });
  });
});
