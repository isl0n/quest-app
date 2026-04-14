import * as generatedApi from './index';
import * as fragmentMasking from './fragment-masking';
import * as gqlHelpers from './gql';

describe('web-data-access-gql generated entrypoint', () => {
  it('re-exports fragment helpers and gql runtime from a single barrel', () => {
    expect(generatedApi.useFragment).toBe(fragmentMasking.useFragment);
    expect(generatedApi.makeFragmentData).toBe(fragmentMasking.makeFragmentData);
    expect(generatedApi.isFragmentReady).toBe(fragmentMasking.isFragmentReady);
    expect(generatedApi.gql).toBe(gqlHelpers.gql);
  });
});
