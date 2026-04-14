import {
  isAdminNotFoundError,
  resolveAdminCreateUserDuplicateError,
  resolveAdminUserDuplicateError,
  toAdminActionErrorMessage
} from './admin-form-error.utils';

describe('admin form error utils', () => {
  it('maps nested duplicate email errors to the email field message', () => {
    const error: Record<string, unknown> = {
      graphQLErrors: [
        {
          extensions: {
            code: 'P2002'
          },
          message: '  User email already exists  '
        }
      ]
    };

    error['self'] = error;

    expect(resolveAdminUserDuplicateError(error)).toEqual({
      field: 'email',
      message: 'Пользователь с таким email уже существует.'
    });
    expect(resolveAdminCreateUserDuplicateError(error)).toEqual({
      field: 'email',
      message: 'Пользователь с таким email уже существует.'
    });
  });

  it('maps username duplicate hints from localized messages', () => {
    expect(
      resolveAdminUserDuplicateError({
        cause: {
          statusCode: 409,
          message: 'Имя пользователя уже используется'
        }
      })
    ).toEqual({
      field: 'userName',
      message: 'Пользователь с таким именем уже существует.'
    });
  });

  it('falls back to a generic duplicate message when the field cannot be derived', () => {
    expect(
      resolveAdminUserDuplicateError({
        status: 409,
        message: 'Duplicate entry'
      })
    ).toEqual({
      field: null,
      message: 'Пользователь с такими данными уже существует.'
    });
  });

  it('detects not-found errors by code, status, and localized message fragments', () => {
    expect(
      isAdminNotFoundError({
        graphQLErrors: [{ extensions: { code: 'NOT_FOUND' } }]
      })
    ).toBe(true);
    expect(
      isAdminNotFoundError({
        networkError: { statusCode: 404 }
      })
    ).toBe(true);
    expect(isAdminNotFoundError({ message: 'Пользователь не найден' })).toBe(
      true
    );
    expect(isAdminNotFoundError({ message: 'Validation failed' })).toBe(false);
  });

  it('returns the first normalized admin action message or the fallback', () => {
    expect(
      toAdminActionErrorMessage(
        {
          graphQLErrors: [
            { message: '   ' },
            { message: '  Сначала исправьте форму  ' }
          ]
        },
        'Что-то пошло не так.'
      )
    ).toBe('Сначала исправьте форму');

    expect(toAdminActionErrorMessage({}, 'Что-то пошло не так.')).toBe(
      'Что-то пошло не так.'
    );
  });
});
