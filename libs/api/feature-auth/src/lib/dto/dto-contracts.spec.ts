import { AuthPayload } from './auth.payload';
import { ChangeMyPasswordInput } from './change-my-password.input';
import { LoginInput } from './login.input';

describe('auth dto contracts', () => {
  it('keeps graphql field type metadata for login and password payloads', () => {
    expect(Reflect.getMetadata('design:type', AuthPayload.prototype, 'accessToken')).toBe(
      String
    );
    expect(Reflect.getMetadata('design:type', LoginInput.prototype, 'email')).toBe(
      String
    );
    expect(Reflect.getMetadata('design:type', LoginInput.prototype, 'password')).toBe(
      String
    );
    expect(
      Reflect.getMetadata(
        'design:type',
        ChangeMyPasswordInput.prototype,
        'currentPassword'
      )
    ).toBe(String);
    expect(
      Reflect.getMetadata(
        'design:type',
        ChangeMyPasswordInput.prototype,
        'newPassword'
      )
    ).toBe(String);
  });

  it('keeps auth dto runtime shapes stable for resolver/service usage', () => {
    const payload = new AuthPayload();
    const loginInput = new LoginInput();
    const changePasswordInput = new ChangeMyPasswordInput();

    payload.accessToken = 'jwt-token';
    loginInput.email = 'roman@example.com';
    loginInput.password = 'secret-pass';
    changePasswordInput.currentPassword = 'old-pass';
    changePasswordInput.newPassword = 'new-pass';

    expect(payload.accessToken).toBe('jwt-token');
    expect(loginInput).toMatchObject({
      email: 'roman@example.com',
      password: 'secret-pass'
    });
    expect(changePasswordInput).toMatchObject({
      currentPassword: 'old-pass',
      newPassword: 'new-pass'
    });
  });
});
