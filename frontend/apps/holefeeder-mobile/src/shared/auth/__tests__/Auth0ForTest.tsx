import { TokenInfo, User } from '@holefeeder/shared/core';
import React, { useSyncExternalStore } from 'react';
import { type Auth0ContextInterface, type Credentials } from 'react-native-auth0';
import { Auth0Context } from 'react-native-auth0/src/hooks/Auth0Context';

type Auth0State = { user: User | null; error: Error | null; isLoading: boolean };

export type Auth0ForTest = ReturnType<typeof Auth0ForTest>;

export const anAuth0Error = (code: string, type: string = code) =>
  Object.assign(new Error(`${code}: arranged failure`), { code: code, type: type });

export const Auth0ForTest = (initial?: Partial<Auth0State>) => {
  let state: Auth0State = { user: null, error: null, isLoading: false, ...initial };
  const listeners = new Set<() => void>();
  const update = (changes: Partial<Auth0State>) => {
    state = { ...state, ...changes };
    listeners.forEach((listener) => listener());
  };

  let renewal: () => Promise<{ user: User; token: TokenInfo }> = () => Promise.reject(anAuth0Error('NO_CREDENTIALS'));
  let sessionClearing: () => Promise<void> = () => Promise.resolve();

  const getCredentials = jest.fn(async (): Promise<Credentials> => {
    try {
      const { user, token } = await renewal();
      update({ user: user });
      return { idToken: 'id-token', accessToken: token.token, tokenType: 'Bearer', expiresAt: token.expiresAt };
    } catch (error) {
      update({ error: error as Error });
      throw error;
    }
  });

  const clearCredentials = jest.fn(async () => update({ user: null, error: null }));

  const clearSession = jest.fn(async () => {
    try {
      await sessionClearing();
      update({ user: null, error: null });
    } catch (error) {
      update({ error: error as Error });
      throw error;
    }
  });

  const authorize = jest.fn();

  const Provider = ({ children }: { children: React.ReactNode }) => {
    const current = useSyncExternalStore(
      (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      () => state
    );
    const value = {
      ...current,
      getCredentials: getCredentials,
      clearCredentials: clearCredentials,
      clearSession: clearSession,
      authorize: authorize,
    } as unknown as Auth0ContextInterface;
    return <Auth0Context.Provider value={value}>{children}</Auth0Context.Provider>;
  };

  return {
    Provider: Provider,
    getCredentials: getCredentials,
    clearCredentials: clearCredentials,
    clearSession: clearSession,
    renewsWith: (user: User, token: TokenInfo) => {
      renewal = () => Promise.resolve({ user: user, token: token });
    },
    failsRenewalWith: (error: Error) => {
      renewal = () => Promise.reject(error);
    },
    failsSessionClearingWith: (error: Error) => {
      sessionClearing = () => Promise.reject(error);
    },
  };
};
