import {
  AnswerAdminFieldsFragmentDoc,
  type AnswerAdminFieldsFragment,
} from './graphql';
import {
  isFragmentReady,
  makeFragmentData,
  useFragment,
} from './fragment-masking';

describe('generated fragment masking helpers', () => {
  const fragmentData: AnswerAdminFieldsFragment = {
    __typename: 'Answer',
    id: 'answer-1',
    questionId: 'question-1',
    text: 'Правильный ответ',
    isCorrect: true,
  };

  it('returns the same data from makeFragmentData and useFragment', () => {
    const maskedData = makeFragmentData(fragmentData, AnswerAdminFieldsFragmentDoc);

    expect(maskedData).toBe(fragmentData);
    expect(useFragment(AnswerAdminFieldsFragmentDoc, maskedData)).toBe(fragmentData);
    expect(useFragment(AnswerAdminFieldsFragmentDoc, [maskedData])).toEqual([
      fragmentData,
    ]);
    expect(
      useFragment(AnswerAdminFieldsFragmentDoc, null as never),
    ).toBeNull();
    expect(
      useFragment(AnswerAdminFieldsFragmentDoc, undefined as never),
    ).toBeUndefined();
    expect(
      useFragment(AnswerAdminFieldsFragmentDoc, [maskedData] as const),
    ).toEqual([fragmentData]);
  });

  it('treats fragments as ready when the query has no deferred metadata', () => {
    expect(
      isFragmentReady({} as never, AnswerAdminFieldsFragmentDoc, fragmentData as never),
    ).toBe(true);
  });

  it('checks deferred fragment fields when query metadata is present', () => {
    const queryNode = {
      __meta__: {
        deferredFields: {
          AnswerAdminFields: ['text'],
        },
      },
    };

    expect(
      isFragmentReady(
        queryNode as never,
        AnswerAdminFieldsFragmentDoc,
        { id: 'answer-1' } as never,
      ),
    ).toBe(false);
    expect(
      isFragmentReady(
        queryNode as never,
        AnswerAdminFieldsFragmentDoc,
        fragmentData as never,
      ),
    ).toBe(true);
  });

  it('returns false when deferred metadata exists but does not include the fragment name', () => {
    const queryNode = {
      __meta__: {
        deferredFields: {
          AnotherFragment: ['text'],
        },
      },
    };

    expect(
      isFragmentReady(
        queryNode as never,
        AnswerAdminFieldsFragmentDoc,
        fragmentData as never,
      ),
    ).toBe(false);
  });
});
