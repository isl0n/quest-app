import { ExecutionContext } from '@nestjs/common';
import { ROUTE_ARGS_METADATA } from '@nestjs/common/constants';
import { GqlExecutionContext } from '@nestjs/graphql';

import { CurrentUser } from './current-user.decorator';

describe('CurrentUser', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns req.user from the graphql execution context', () => {
    const requestUser = {
      id: 'user-1',
      email: 'roman@example.com',
      role: 'ADMIN'
    };
    const context = {} as ExecutionContext;

    jest.spyOn(GqlExecutionContext, 'create').mockReturnValue({
      getContext: jest.fn().mockReturnValue({
        req: { user: requestUser }
      })
    } as unknown as GqlExecutionContext);

    class TestResolver {
      test(@CurrentUser() user: unknown): unknown {
        return user;
      }
    }

    const metadata =
      Reflect.getMetadata(ROUTE_ARGS_METADATA, TestResolver, 'test') ??
      Reflect.getMetadata(ROUTE_ARGS_METADATA, TestResolver.prototype, 'test');
    const factory = (
      Object.values(metadata)[0] as {
        factory: (data: unknown, ctx: ExecutionContext) => unknown;
      }
    ).factory;

    expect(factory(undefined, context)).toBe(requestUser);
  });
});
