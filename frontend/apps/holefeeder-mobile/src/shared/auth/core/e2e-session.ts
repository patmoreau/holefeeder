import { Jwt, Result, TokenInfo, User } from '@holefeeder/shared/core';
import { LinkQuery } from '@/shared/core/link-query';

export const E2eSessionErrors = {
  invalidLink: 'invalid-link',
  missingToken: 'missing-token',
  invalidToken: 'invalid-token',
  missingSubject: 'missing-subject',
  missingExpiry: 'missing-expiry',
  expiredToken: 'expired-token',
};

export type E2eSessionData = TokenInfo & { user: User };

const E2E_TOKEN_PARAM = 'e2e-auth-token';

// Accepts holefeeder://?e2e-auth-token=<jwt>[&email=…][&name=…]. The link targets the
// root deliberately: expo-router turns any other host into a route, and an unknown
// route crashes the render. The expiry and the subject come from the token itself, so
// a link cannot claim a session the token does not actually grant.
const parseLink = (link: string): Result<E2eSessionData> => {
  const match = /^[a-z][a-z0-9+.-]*:\/\/([^/?#]*)(\/?)(?:\?([^#]*))?$/i.exec(link);
  if (!match || match[1] !== '') return Result.failure([E2eSessionErrors.invalidLink]);

  const params = LinkQuery.parse(match[3] ?? '');

  const token = params[E2E_TOKEN_PARAM];
  if (!token) return Result.failure([E2eSessionErrors.missingToken]);

  const payloadResult = Jwt.payload(token);
  if (payloadResult.isFailure) return Result.failure(payloadResult.errors);

  const { sub, exp } = payloadResult.value;
  if (typeof sub !== 'string' || sub === '') return Result.failure([E2eSessionErrors.missingSubject]);
  if (typeof exp !== 'number') return Result.failure([E2eSessionErrors.missingExpiry]);
  if (exp <= Math.floor(Date.now() / 1000)) return Result.failure([E2eSessionErrors.expiredToken]);

  return Result.success({
    token: token,
    // Seconds since the epoch, matching what react-native-auth0 reports.
    expiresAt: exp,
    user: {
      sub: sub,
      ...(params.email ? { email: params.email } : {}),
      ...(params.name ? { name: params.name } : {}),
    },
  });
};

export const E2eSession = {
  parseLink: parseLink,
};
