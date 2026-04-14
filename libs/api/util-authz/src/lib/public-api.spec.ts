import * as publicApi from '../index';
import type { JwtPayload } from '../index';
import type { RequestUser } from '../index';

describe('api-util-authz public api', () => {
  it('should expose guards, decorators, and auth types', () => {
    const jwtPayload: JwtPayload = {
      sub: 'user-1',
      email: 'roman@example.com',
      role: 'ADMIN'
    };
    const requestUser: RequestUser = {
      id: 'user-1',
      email: 'roman@example.com',
      role: 'ADMIN'
    };

    expect(publicApi.GqlAuthGuard).toBeDefined();
    expect(publicApi.RolesGuard).toBeDefined();
    expect(publicApi.Roles).toBeDefined();
    expect(publicApi.CurrentUser).toBeDefined();
    expect(jwtPayload.sub).toBe('user-1');
    expect(requestUser.id).toBe('user-1');
  });
});
