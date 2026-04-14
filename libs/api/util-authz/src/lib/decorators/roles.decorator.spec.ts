import { ROLES_KEY, Roles } from './roles.decorator';

describe('Roles', () => {
  it('stores required roles as handler metadata', () => {
    class TestResolver {
      @Roles('ADMIN', 'USER')
      test(): undefined {
        return undefined;
      }
    }

    expect(Reflect.getMetadata(ROLES_KEY, TestResolver.prototype.test)).toEqual([
      'ADMIN',
      'USER'
    ]);
  });
});
