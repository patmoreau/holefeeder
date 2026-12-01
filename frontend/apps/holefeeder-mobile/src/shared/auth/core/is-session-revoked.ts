const REFUSED_BY_AUTH0 = [
  'invalid_grant',
  'invalid_refresh_token',
  'missing_refresh_token',
  'login_required',
  'consent_required',
  'mfa_required',
];
const GONE_FROM_DEVICE = ['NO_CREDENTIALS', 'NO_REFRESH_TOKEN', 'SESSION_EXPIRED'];

export const isSessionRevoked = (error: unknown): boolean => {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const { code, type } = error as { code?: unknown; type?: unknown };

  return (typeof code === 'string' && REFUSED_BY_AUTH0.includes(code)) || (typeof type === 'string' && GONE_FROM_DEVICE.includes(type));
};
