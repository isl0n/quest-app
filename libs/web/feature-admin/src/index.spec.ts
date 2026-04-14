import * as publicApi from './index';

describe('web-feature-admin root entrypoint', () => {
  it('re-exports admin routes together with the legacy placeholder component', () => {
    expect(publicApi.adminRoutes).toBeDefined();
    expect(publicApi.WebFeatureAdmin).toBeDefined();
  });
});
