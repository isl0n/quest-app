import * as publicApi from '../index';

describe('web-util-auth public api', () => {
  it('should expose token helpers', () => {
    expect(publicApi.getAuthToken).toBeDefined();
    expect(publicApi.setAuthToken).toBeDefined();
    expect(publicApi.clearAuthToken).toBeDefined();
  });
});
