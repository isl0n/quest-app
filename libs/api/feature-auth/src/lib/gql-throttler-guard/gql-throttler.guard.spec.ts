import { GqlThrottlerGuard } from './gql-throttler.guard';
import { ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Reflector } from '@nestjs/core';
import {
  ThrottlerModuleOptions,
  ThrottlerStorage,
} from '@nestjs/throttler';

describe('GqlThrottlerGuard', () => {
  const createGuard = () => {
    const options: ThrottlerModuleOptions = [
      {
        ttl: 60000,
        limit: 10,
      },
    ];
    const storageService: ThrottlerStorage = {
      increment: jest.fn(),
    };

    return new GqlThrottlerGuard(options, storageService, new Reflector());
  };

  it('should be defined', () => {
    expect(createGuard()).toBeDefined();
  });

  it('should return req and res from gql context', () => {
    const guard = createGuard();
    const req = { ip: '127.0.0.1' };
    const res = { statusCode: 200 };
    const context = {} as ExecutionContext;

    jest
      .spyOn(GqlExecutionContext, 'create')
      .mockReturnValue({ getContext: () => ({ req, res }) } as never);

    const result = guard.getRequestResponse(context);

    expect(result).toEqual({ req, res });
  });

  it('should call GqlExecutionContext.create with execution context', () => {
    const guard = createGuard();
    const context = {} as ExecutionContext;
    const createSpy = jest
      .spyOn(GqlExecutionContext, 'create')
      .mockReturnValue({ getContext: () => ({ req: {}, res: {} }) } as never);

    guard.getRequestResponse(context);

    expect(createSpy).toHaveBeenCalledWith(context);
  });
});
