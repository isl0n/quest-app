import * as publicApi from './index';

describe('web-data-access-gql root entrypoint', () => {
  it('re-exports the public GraphQL bootstrap and generated runtime surface', () => {
    expect(publicApi.provideWebDataAccessGql).toBeDefined();
    expect(publicApi.GRAPHQL_ENDPOINT).toBeDefined();
    expect(publicApi.QUEST_RESULT_ARCHIVE_CREATE_MUTATION).toBeDefined();
    expect(publicApi.gql).toBeDefined();
    expect(publicApi.useFragment).toBeDefined();
    expect(publicApi.LoginDocument).toBeDefined();
    expect(publicApi.MeDocument).toBeDefined();
  });
});
