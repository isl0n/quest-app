import * as publicApi from '../index';

describe('api-feature-results public api', () => {
  it('should expose the feature results module', () => {
    expect(publicApi.FeatureResultsModule).toBeDefined();
  });
});
