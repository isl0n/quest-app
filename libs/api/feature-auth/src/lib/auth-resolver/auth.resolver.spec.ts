import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerStorage, getOptionsToken } from '@nestjs/throttler';

import { GqlAuthGuard } from '@quest-app/api-util-authz';

import { GqlThrottlerGuard } from '../gql-throttler-guard/gql-throttler.guard';
import { AuthResolver } from './auth.resolver';
import { AuthService } from './auth.service';

describe('AuthResolver', () => {
  let resolver: AuthResolver;
  let authService: {
    login: jest.Mock;
    me: jest.Mock;
    changeMyPassword: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      login: jest.fn(),
      me: jest.fn(),
      changeMyPassword: jest.fn()
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthResolver,
        {
          provide: AuthService,
          useValue: authService
        },
        {
          provide: getOptionsToken(),
          useValue: [{ ttl: 60000, limit: 10 }]
        },
        {
          provide: ThrottlerStorage,
          useValue: { increment: jest.fn() }
        }
      ]
    }).compile();

    resolver = module.get<AuthResolver>(AuthResolver);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });

  it('should keep login throttled and authenticated operations behind GqlAuthGuard', () => {
    expect(
      Reflect.getMetadata(GUARDS_METADATA, AuthResolver.prototype.login)
    ).toEqual([GqlThrottlerGuard]);
    expect(
      Reflect.getMetadata(GUARDS_METADATA, AuthResolver.prototype.me)
    ).toEqual([GqlAuthGuard]);
    expect(
      Reflect.getMetadata(
        GUARDS_METADATA,
        AuthResolver.prototype.changeMyPassword
      )
    ).toEqual([GqlAuthGuard]);
  });

  it('login should call auth service with email and password', async () => {
    const input = { email: 'test@example.com', password: 'secret' };
    const payload = { accessToken: 'token' };
    authService.login.mockResolvedValue(payload);

    await expect(resolver.login(input)).resolves.toEqual(payload);
    expect(authService.login).toHaveBeenCalledWith(input.email, input.password);
    expect(authService.login).toHaveBeenCalledTimes(1);
  });

  it('login should propagate auth service errors', async () => {
    const input = { email: 'test@example.com', password: 'secret' };
    const error = new Error('Invalid credentials');
    authService.login.mockRejectedValue(error);

    await expect(resolver.login(input)).rejects.toThrow('Invalid credentials');
    expect(authService.login).toHaveBeenCalledWith(input.email, input.password);
    expect(authService.login).toHaveBeenCalledTimes(1);
  });

  it('me should call auth service with current user id', async () => {
    const user = { id: 'user-1', email: 'test@example.com', role: 'USER' };
    authService.me.mockResolvedValue(user);

    await expect(resolver.me({ id: 'user-1' })).resolves.toEqual(user);
    expect(authService.me).toHaveBeenCalledWith('user-1');
    expect(authService.me).toHaveBeenCalledTimes(1);
  });

  it('me should propagate auth service errors', async () => {
    const user = { id: 'user-1' };
    const error = new Error('User not found');
    authService.me.mockRejectedValue(error);

    await expect(resolver.me(user)).rejects.toThrow('User not found');
    expect(authService.me).toHaveBeenCalledWith(user.id);
    expect(authService.me).toHaveBeenCalledTimes(1);
  });

  it('changeMyPassword should call auth service with current user id and passwords', async () => {
    const input = { currentPassword: 'old-secret', newPassword: 'new-secret' };
    const user = { id: 'user-1', email: 'test@example.com', role: 'USER' };
    authService.changeMyPassword.mockResolvedValue(true);

    await expect(resolver.changeMyPassword(input, user)).resolves.toBe(true);
    expect(authService.changeMyPassword).toHaveBeenCalledWith(
      user.id,
      input.currentPassword,
      input.newPassword
    );
    expect(authService.changeMyPassword).toHaveBeenCalledTimes(1);
  });

  it('changeMyPassword should propagate auth service errors', async () => {
    const input = {
      currentPassword: 'wrong-secret',
      newPassword: 'new-secret'
    };
    const user = { id: 'user-1', email: 'test@example.com', role: 'USER' };
    const error = new Error('Invalid current password');
    authService.changeMyPassword.mockRejectedValue(error);

    await expect(resolver.changeMyPassword(input, user)).rejects.toThrow(
      'Invalid current password'
    );
    expect(authService.changeMyPassword).toHaveBeenCalledWith(
      user.id,
      input.currentPassword,
      input.newPassword
    );
  });
});
