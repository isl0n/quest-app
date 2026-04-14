import * as publicApi from '../index';

describe('api-feature-config public api', () => {
  it('should expose the config module', () => {
    expect(publicApi.ApiConfigModule).toBeDefined();
  });
});
