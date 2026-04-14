import * as publicApi from '../index';

describe('web-data-access-auth public api', () => {
  it('should expose auth providers without leaking the internal store', () => {
    expect(publicApi.provideWebDataAccessAuth).toBeDefined();
    expect(publicApi).not.toHaveProperty('AuthStore');
  });
});
