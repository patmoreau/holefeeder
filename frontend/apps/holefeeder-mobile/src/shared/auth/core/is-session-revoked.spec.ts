import { isSessionRevoked } from '@/shared/auth/core/is-session-revoked';

const aCredentialsError = (code: string, type: string) => Object.assign(new Error(`${code}: renewal failed`), { code: code, type: type });

describe('isSessionRevoked', () => {
  it.each(['invalid_grant', 'invalid_refresh_token', 'missing_refresh_token', 'login_required', 'consent_required', 'mfa_required'])(
    'recognises a refresh Auth0 refused with %s',
    (code) => {
      expect(isSessionRevoked(aCredentialsError(code, 'RENEW_FAILED'))).toBe(true);
    }
  );

  it.each(['NO_CREDENTIALS', 'NO_REFRESH_TOKEN', 'SESSION_EXPIRED'])('recognises a session the device no longer holds (%s)', (type) => {
    expect(isSessionRevoked(aCredentialsError(type, type))).toBe(true);
  });

  it('keeps the session when the renewal failed without an answer from Auth0', () => {
    expect(isSessionRevoked(aCredentialsError('RENEW_FAILED', 'RENEW_FAILED'))).toBe(false);
  });

  it('keeps the session when the network is down', () => {
    expect(isSessionRevoked(aCredentialsError('a0.network_error', 'UNKNOWN_ERROR'))).toBe(false);
    expect(isSessionRevoked(aCredentialsError('temporarily_unavailable', 'NO_NETWORK'))).toBe(false);
  });

  it('keeps the session when Auth0 itself fails', () => {
    expect(isSessionRevoked(aCredentialsError('server_error', 'API_ERROR'))).toBe(false);
  });

  it('handles values that are not errors at all', () => {
    expect(isSessionRevoked(undefined)).toBe(false);
    expect(isSessionRevoked(null)).toBe(false);
    expect(isSessionRevoked('invalid_grant')).toBe(false);
  });
});
