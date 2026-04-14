import * as publicApi from '../index';

describe('web-data-access-gql public api', () => {
  it('should expose graphql providers, tokens, and generated helpers', () => {
    expect(publicApi.provideWebDataAccessGql).toBeDefined();
    expect(publicApi.GRAPHQL_ENDPOINT).toBeDefined();
    expect(publicApi.gql).toBeDefined();
    expect(publicApi.useFragment).toBeDefined();
    expect(publicApi.LoginDocument).toBeDefined();
    expect(publicApi.ChangeMyPasswordDocument).toBeDefined();
  });
});
