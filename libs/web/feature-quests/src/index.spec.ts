import * as publicApi from './index';

describe('web-feature-quests root entrypoint', () => {
  it('re-exports quest routes together with the legacy placeholder component', () => {
    expect(publicApi.questsRoutes).toBeDefined();
    expect(publicApi.WebFeatureQuests).toBeDefined();
  });
});
