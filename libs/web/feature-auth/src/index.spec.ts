import * as publicApi from './index';

describe('web-feature-auth root entrypoint', () => {
  it('re-exports auth routes, the legacy placeholder component, and profile results store', () => {
    expect(publicApi.authRoutes).toBeDefined();
    expect(publicApi.WebFeatureAuth).toBeDefined();
    expect(publicApi.ProfileResultsStore).toBeDefined();
  });
});
