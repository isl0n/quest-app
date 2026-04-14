import * as publicApi from '../index';

describe('api-feature-users public api', () => {
  it('should expose the feature users module', () => {
    expect(publicApi.FeatureUsersModule).toBeDefined();
  });
});
