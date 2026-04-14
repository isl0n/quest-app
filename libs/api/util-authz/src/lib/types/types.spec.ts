import type { JwtPayload } from './jwt-payload';
import type { RequestUser } from './request-user';

describe('api-util-authz types', () => {
  it('keeps jwt payload and request user identity contracts aligned', () => {
    const payload: JwtPayload = {
      sub: 'user-1',
      email: 'roman@example.com',
      role: 'ADMIN'
    };
    const user: RequestUser = {
      id: payload.sub,
      email: payload.email,
      role: payload.role
    };

    expect(payload.sub).toBe('user-1');
    expect(user).toEqual({
      id: 'user-1',
      email: 'roman@example.com',
      role: 'ADMIN'
    });
  });
});
