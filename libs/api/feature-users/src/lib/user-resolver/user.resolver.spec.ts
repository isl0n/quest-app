import { Test, TestingModule } from '@nestjs/testing';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { GqlAuthGuard, RolesGuard, ROLES_KEY } from '@quest-app/api-util-authz';
import { UserResolver } from './user.resolver';
import { UserService } from '../user-service/user.service';
import { UserCountLoader } from './user-count.loader';
import { SortOrder } from '@quest-app/api-data-access-prisma/gql';
import {
  AdminCreateUserInput,
  AdminResetPasswordInput,
  AdminUpdateUserInput,
  UserOrderField,
} from '../dto';

describe('UserResolver', () => {
  type ListPageArgs = Parameters<UserResolver['listPage']>[0];
  type CountParent = Parameters<UserResolver['resolveCount']>[0];

  let resolver: UserResolver;
  let userService: {
    listUsersPage: jest.Mock;
    getUser: jest.Mock;
    adminCreateUser: jest.Mock;
    adminUpdateUser: jest.Mock;
    adminResetPassword: jest.Mock;
    adminDeleteUser: jest.Mock;
  };
  let userCountLoader: {
    load: jest.Mock;
  };

  beforeEach(async () => {
    userService = {
      listUsersPage: jest.fn(),
      getUser: jest.fn(),
      adminCreateUser: jest.fn(),
      adminUpdateUser: jest.fn(),
      adminResetPassword: jest.fn(),
      adminDeleteUser: jest.fn(),
    };
    userCountLoader = {
      load: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserResolver,
        {
          provide: UserService,
          useValue: userService,
        },
        {
          provide: UserCountLoader,
          useValue: userCountLoader,
        },
      ],
    }).compile();

    resolver = module.get<UserResolver>(UserResolver);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });

  it('should keep ADMIN guards on all admin queries and mutations', () => {
    const adminOnlyMethods = [
      UserResolver.prototype.listPage,
      UserResolver.prototype.get,
      UserResolver.prototype.adminCreateUser,
      UserResolver.prototype.adminUpdateUser,
      UserResolver.prototype.adminResetPassword,
      UserResolver.prototype.adminDeleteUser,
    ];

    for (const method of adminOnlyMethods) {
      expect(Reflect.getMetadata(GUARDS_METADATA, method)).toEqual([
        GqlAuthGuard,
        RolesGuard,
      ]);
      expect(Reflect.getMetadata(ROLES_KEY, method)).toEqual(['ADMIN']);
    }
  });

  it('listPage should return paged users from service', async () => {
    const page = {
      items: [{ id: '1', email: 'a@example.com' }],
      totalCount: 42,
    };
    userService.listUsersPage.mockResolvedValue(page);

    await expect(
      resolver.listPage({
        skip: 10,
        take: 5,
        filter: { userNameContains: 'ali' },
        orderBy: [{ field: UserOrderField.UserName, direction: SortOrder.asc }],
      } as ListPageArgs),
    ).resolves.toEqual(page);

    expect(userService.listUsersPage).toHaveBeenCalledWith({
      skip: 10,
      take: 5,
      where: {
        userName: { contains: 'ali', mode: 'insensitive' },
      },
      orderBy: [{ userName: 'asc' }],
    });
    expect(userService.listUsersPage).toHaveBeenCalledTimes(1);
  });

  it('get should call service with id and return user', async () => {
    const user = { id: '1', email: 'a@example.com' };
    userService.getUser.mockResolvedValue(user);

    await expect(resolver.get('1')).resolves.toEqual(user);
    expect(userService.getUser).toHaveBeenCalledWith('1');
    expect(userService.getUser).toHaveBeenCalledTimes(1);
  });

  it('resolveCount should read counts through the batched loader', async () => {
    userCountLoader.load.mockResolvedValue({
      results: 6,
      archivedResults: 2,
      authoredQuests: 1,
    });

    await expect(
      resolver.resolveCount({ id: 'user-1' } as CountParent),
    ).resolves.toEqual({
      results: 6,
      archivedResults: 2,
      authoredQuests: 1,
    });

    expect(userCountLoader.load).toHaveBeenCalledWith('user-1');
    expect(userCountLoader.load).toHaveBeenCalledTimes(1);
  });

  it('adminCreateUser should call service and return created user', async () => {
    const input = {
      email: 'new@example.com',
      userName: 'new-user',
      password: 'secret',
      role: 'USER',
    } as AdminCreateUserInput;
    const createdUser = { id: '1', email: 'new@example.com' };

    userService.adminCreateUser.mockResolvedValue(createdUser);

    await expect(resolver.adminCreateUser(input)).resolves.toEqual(createdUser);
    expect(userService.adminCreateUser).toHaveBeenCalledWith(input);
    expect(userService.adminCreateUser).toHaveBeenCalledTimes(1);
  });

  it('adminUpdateUser should call service and return updated user', async () => {
    const input = { id: '1', email: 'updated@example.com' } as AdminUpdateUserInput;
    const updatedUser = { id: '1', email: 'updated@example.com' };

    userService.adminUpdateUser.mockResolvedValue(updatedUser);

    await expect(resolver.adminUpdateUser(input)).resolves.toEqual(updatedUser);
    expect(userService.adminUpdateUser).toHaveBeenCalledWith(input);
    expect(userService.adminUpdateUser).toHaveBeenCalledTimes(1);
  });

  it('adminResetPassword should call service and return result', async () => {
    const input = { userId: '1', newPassword: 'new-secret' } as AdminResetPasswordInput;

    userService.adminResetPassword.mockResolvedValue(true);

    await expect(resolver.adminResetPassword(input)).resolves.toBe(true);
    expect(userService.adminResetPassword).toHaveBeenCalledWith(input);
    expect(userService.adminResetPassword).toHaveBeenCalledTimes(1);
  });

  it('adminDeleteUser should call service with id and return result', async () => {
    userService.adminDeleteUser.mockResolvedValue(true);

    await expect(resolver.adminDeleteUser('1')).resolves.toBe(true);
    expect(userService.adminDeleteUser).toHaveBeenCalledWith('1');
    expect(userService.adminDeleteUser).toHaveBeenCalledTimes(1);
  });
});
