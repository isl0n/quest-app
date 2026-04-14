import * as gqlApi from './gql';
import * as prismaClientApi from './prisma-client';
import { PRISMA } from './prisma.token';

describe('api-data-access-prisma generated entrypoints', () => {
  it('exposes generated graphql enums used by backend dto contracts', () => {
    expect(gqlApi.Role).toBeDefined();
    expect(gqlApi.SortOrder).toBeDefined();
    expect(gqlApi.Role.ADMIN).toBe('ADMIN');
    expect(gqlApi.SortOrder.desc).toBe('desc');
  });

  it('exposes prisma client runtime symbols and stable token identity', () => {
    expect(prismaClientApi.PrismaClient).toBeDefined();
    expect(prismaClientApi.Prisma).toBeDefined();
    expect(prismaClientApi.Role).toEqual(
      expect.objectContaining({
        USER: 'USER',
        ADMIN: 'ADMIN'
      })
    );
    expect(String(PRISMA)).toBe('Symbol(PRISMA)');
  });
});
