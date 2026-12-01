import { anAuthenticationState, aTokenInfo } from '@holefeeder/shared/testkit';
import { HolefeederConfig } from '@/config/holefeeder-config';
import { PowerSyncConnector } from '@/shared/persistence/powersync-connector';

const config = { powersyncConfig: { url: 'https://powersync.test' } } as HolefeederConfig;

describe('PowerSyncConnector', () => {
  describe('fetchCredentials', () => {
    it('should read the token expiry as seconds since the epoch', async () => {
      const token = aTokenInfo({ expiresAt: 1893456000 });
      const connector = PowerSyncConnector(anAuthenticationState({ getToken: () => Promise.resolve(token) }), config);

      const credentials = await connector.fetchCredentials();

      expect(credentials).toEqual({
        endpoint: 'https://powersync.test',
        token: token.token,
        expiresAt: new Date('2030-01-01T00:00:00Z'),
      });
    });

    it('should return no credentials when there is no token', async () => {
      const connector = PowerSyncConnector(anAuthenticationState({ getToken: () => Promise.resolve(undefined) }), config);

      const credentials = await connector.fetchCredentials();

      expect(credentials).toBeNull();
    });
  });
});
