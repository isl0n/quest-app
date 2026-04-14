import * as publicApi from '../index';

describe('api-feature-quests public api', () => {
  it('should expose the feature quests module', () => {
    expect(publicApi.FeatureQuestsModule).toBeDefined();
  });
});
