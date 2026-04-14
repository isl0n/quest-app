import * as publicApi from '../index';

describe('api-feature-auth public api', () => {
  it('should expose the feature auth module', () => {
    expect(publicApi.FeatureAuthModule).toBeDefined();
  });
});
