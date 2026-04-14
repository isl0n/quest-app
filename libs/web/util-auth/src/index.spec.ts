import * as publicApi from './index';

describe('web-util-auth root entrypoint', () => {
  it('re-exports auth contracts, storage helpers, services, redirects, and guards', () => {
    expect(publicApi.AUTH_SESSION).toBeDefined();
    expect(publicApi.AUTH_LOGOUT_HANDLER).toBeDefined();
    expect(publicApi.getAuthUser).toBeDefined();
    expect(publicApi.getAuthToken).toBeDefined();
    expect(publicApi.getAuthTokenStorageKey).toBeDefined();
    expect(publicApi.parseAuthTokenPayload).toBeDefined();
    expect(publicApi.createLoginRedirect).toBeDefined();
    expect(publicApi.AuthSessionService).toBeDefined();
    expect(publicApi.LogoutService).toBeDefined();
    expect(publicApi.authOnlyGuard).toBeDefined();
    expect(publicApi.guestOnlyGuard).toBeDefined();
    expect(publicApi.adminOnlyGuard).toBeDefined();
  });
});
