import {
  isNotFoundGraphQlError,
  isQuestAlreadyCompletedGraphQlError,
  isUnauthenticatedGraphQlError,
  resolveQuestCreateDuplicateError,
  resolveQuestUpdateDuplicateError,
  toGraphQlErrorMessage
} from './apollo-error.utils';

describe('apollo error utils', () => {
  it('maps nested duplicate title conflicts to the title field message', () => {
    const error = {
      graphQLErrors: [
        {
          extensions: {
            code: 'CONFLICT'
          },
          message: 'Quest title already exists'
        }
      ]
    };

    expect(resolveQuestCreateDuplicateError(error)).toEqual({
      field: 'title',
      message: 'Квест с таким названием уже существует.'
    });
    expect(resolveQuestUpdateDuplicateError(error)).toEqual({
      field: 'title',
      message: 'Квест с таким названием уже существует.'
    });
  });

  it('falls back to a generic duplicate quest message when the field is unknown', () => {
    expect(
      resolveQuestCreateDuplicateError({
        networkError: {
          statusCode: 409,
          result: {
            message: 'Duplicate entry'
          }
        }
      })
    ).toEqual({
      field: null,
      message: 'Квест с такими данными уже существует.'
    });
  });

  it('detects not-found and unauthenticated errors across graphql and network shapes', () => {
    expect(
      isNotFoundGraphQlError({
        graphQLErrors: [{ extensions: { code: 'NOT_FOUND' } }]
      })
    ).toBe(true);
    expect(isNotFoundGraphQlError({ message: 'Квест не найден' })).toBe(true);
    expect(
      isUnauthenticatedGraphQlError({
        networkError: { status: 401 }
      })
    ).toBe(true);
    expect(
      isUnauthenticatedGraphQlError({
        cause: { message: 'Session expired' }
      })
    ).toBe(true);
    expect(isUnauthenticatedGraphQlError({ message: 'Conflict' })).toBe(false);
  });

  it('detects quest already completed conflicts from status and localized message fragments', () => {
    expect(
      isQuestAlreadyCompletedGraphQlError({
        graphQLErrors: [{ extensions: { code: 'CONFLICT' } }]
      })
    ).toBe(true);
    expect(
      isQuestAlreadyCompletedGraphQlError({
        cause: { message: 'Квест уже пройден' }
      })
    ).toBe(true);
    expect(
      isQuestAlreadyCompletedGraphQlError({ message: 'Validation failed' })
    ).toBe(false);
  });

  it('returns the first normalized graphql error message or the fallback', () => {
    expect(
      toGraphQlErrorMessage(
        {
          graphQLErrors: [
            { message: '   ' },
            { message: '  Нельзя сохранить черновик  ' }
          ]
        },
        'Что-то пошло не так.'
      )
    ).toBe('Нельзя сохранить черновик');

    expect(toGraphQlErrorMessage(null, 'Что-то пошло не так.')).toBe(
      'Что-то пошло не так.'
    );
  });
});
