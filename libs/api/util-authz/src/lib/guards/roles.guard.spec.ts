import { RolesGuard } from './roles.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

describe('RolesGuard', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    const reflector = {
      getAllAndOverride: jest.fn(),
    } as unknown as Reflector;

    expect(new RolesGuard(reflector)).toBeDefined();
  });

  it('should allow access when no required roles', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
    } as unknown as ExecutionContext;

    const canActivate = guard.canActivate(context);

    expect(canActivate).toBe(true);
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
      expect.any(String),
      [context.getHandler(), context.getClass()],
    );
  });

  it('should allow access when user role is required', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['admin']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
    } as unknown as ExecutionContext;

    const createSpy = jest
      .spyOn(GqlExecutionContext, 'create')
      .mockReturnValue({
        getContext: jest.fn().mockReturnValue({
          req: { user: { role: 'admin' } },
        }),
      } as unknown as GqlExecutionContext);

    expect(guard.canActivate(context)).toBe(true);
    expect(createSpy).toHaveBeenCalledWith(context);
  });

  it('should deny access when user role is not required', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['admin']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
    } as unknown as ExecutionContext;

    jest.spyOn(GqlExecutionContext, 'create').mockReturnValue({
      getContext: jest.fn().mockReturnValue({
        req: { user: { role: 'user' } },
      }),
    } as unknown as GqlExecutionContext);

    expect(guard.canActivate(context)).toBe(false);
  });

  it('should deny access when user is missing or has no role', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['admin']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
    } as unknown as ExecutionContext;

    jest.spyOn(GqlExecutionContext, 'create').mockReturnValue({
      getContext: jest.fn().mockReturnValue({
        req: {},
      }),
    } as unknown as GqlExecutionContext);

    expect(guard.canActivate(context)).toBe(false);
  });
});
