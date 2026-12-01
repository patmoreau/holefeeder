import { AuthenticationState, Logger, LoginOptions, TokenInfo, User } from '@holefeeder/shared/core';
import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { Auth0Provider, useAuth0 } from 'react-native-auth0';
import { AuthConfig } from '@/shared/auth/core/auth-config';
import { authorizeParameters } from '@/shared/auth/core/authorize-parameters';
import { callbackSchemeOf } from '@/shared/auth/core/callback-scheme';
import { isSessionRevoked } from '@/shared/auth/core/is-session-revoked';
import { isUserCancellation } from '@/shared/auth/core/is-user-cancellation';
import { AppStorage } from '@/shared/persistence/app-storage';
import { DatabaseFactory } from '@/shared/persistence/db';

export const AuthenticationContext = createContext<AuthenticationState | undefined>(undefined);

const logger = Logger.create('AuthenticationProvider');

const SIGNED_IN_USER_KEY = 'auth_signed_in_user';
const MIN_TOKEN_TTL_SECONDS = 60;

const readSignedInUser = (storage: AppStorage): User | undefined => {
  try {
    const stored = storage.getString(SIGNED_IN_USER_KEY);
    return stored ? (JSON.parse(stored) as User) : undefined;
  } catch {
    return undefined;
  }
};

const signedInUserOf = ({ sub, name, givenName, familyName, picture, email }: User): User => ({
  sub: sub,
  name: name,
  givenName: givenName,
  familyName: familyName,
  picture: picture,
  email: email,
});

type Props = { children: React.ReactNode; config: AuthConfig; storage: AppStorage };

const InternalAuthenticationProvider = ({ children, config, storage }: Props) => {
  const { user, error, getCredentials, clearCredentials, isLoading, authorize, clearSession } = useAuth0();
  const [launchUser, setLaunchUser] = useState<User | undefined>(() => readSignedInUser(storage));

  const signedOut = !isLoading && !user;
  const revoked = isSessionRevoked(error);
  if (launchUser && signedOut && (!error || revoked)) {
    setLaunchUser(undefined);
  }
  const restoring = signedOut && !!launchUser && !!error && !revoked;

  const clearDeviceSession = useCallback(async () => {
    await clearCredentials().catch((clearError) => logger.error('Clearing the stored session failed', clearError));
    await DatabaseFactory.instance()?.disconnectAndClear();
  }, [clearCredentials]);

  useEffect(() => {
    if (error) {
      const { name, code, type, message } = error as Error & { code?: string; type?: string };
      logger.warn('Auth0 reported an error', { name: name, code: code, type: type, message: message });
    }
  }, [error]);

  useEffect(() => {
    if (revoked) {
      logger.warn('Auth0 refused the stored session, signing out');
      clearDeviceSession();
    }
  }, [clearDeviceSession, revoked]);

  useEffect(() => {
    if (user) {
      storage.setString(SIGNED_IN_USER_KEY, JSON.stringify(signedInUserOf(user)));
    } else if (signedOut && !restoring) {
      storage.remove(SIGNED_IN_USER_KEY);
    }
  }, [restoring, signedOut, storage, user]);

  const getToken = useCallback(async (): Promise<TokenInfo | undefined> => {
    try {
      const credentials = await getCredentials(undefined, MIN_TOKEN_TTL_SECONDS);
      return credentials ? { token: credentials.accessToken, expiresAt: credentials.expiresAt } : undefined;
    } catch (renewError) {
      if (isSessionRevoked(renewError)) {
        return undefined;
      }
      throw renewError;
    }
  }, [getCredentials]);

  const login = useCallback(
    async (options?: LoginOptions) => {
      try {
        await authorize(authorizeParameters(config, options));
      } catch (error) {
        // Nothing calls login() for its result — it is fired from an onPress — so a
        // rejection here surfaces as an unhandled promise rejection. Backing out of
        // the browser sheet is not a failure and must not read like one.
        if (isUserCancellation(error)) {
          logger.info('Sign-in cancelled by the user');
          return;
        }
        logger.error('Sign-in failed', error);
      }
    },
    [authorize, config]
  );

  const logout = useCallback(async () => {
    try {
      // Both halves must agree. The SDK derives the browser session's callback
      // scheme from the bundle identifier, but the configured logout URI carries a
      // different one (…holefeeder-react… against a bundle of …holefeeder), so Auth0
      // redirected to a scheme nothing was listening on: the round trip never
      // finished and the Auth0 cookie survived, which is why the next sign-in
      // silently reused the previous user. Letting the SDK pick both instead fails
      // too — that URL is not in the tenant's Allowed Logout URLs.
      await clearSession({ returnToUrl: config.logoutRedirectUri }, { customScheme: callbackSchemeOf(config.logoutRedirectUri) });
    } catch (error) {
      // Same story as login: the sign-out sheet can be dismissed, and that is not an
      // error either.
      if (isUserCancellation(error)) {
        logger.info('Sign-out cancelled by the user');
        return;
      }
      logger.error('Sign-out failed, signing out on the device only', error);
      await clearDeviceSession();
      return;
    }
    await DatabaseFactory.instance()?.disconnectAndClear();
  }, [clearDeviceSession, clearSession, config.logoutRedirectUri]);

  const value: AuthenticationState = useMemo(
    () => ({
      user: user ?? (restoring ? launchUser : undefined),
      isLoading: isLoading,
      getToken: getToken,
      login: login,
      logout: logout,
    }),
    [user, restoring, launchUser, isLoading, getToken, login, logout]
  );

  return <AuthenticationContext.Provider value={value}>{children}</AuthenticationContext.Provider>;
};

export const AuthenticationProvider = ({ children, config, storage }: Props) => {
  return (
    <Auth0Provider domain={config.domain} clientId={config.clientId}>
      <InternalAuthenticationProvider config={config} storage={storage}>
        {children}
      </InternalAuthenticationProvider>
    </Auth0Provider>
  );
};
