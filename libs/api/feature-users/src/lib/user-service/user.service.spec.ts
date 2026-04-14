import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { PRISMA } from '@quest-app/api-data-access-prisma';
import { Role } from '@quest-app/api-data-access-prisma/gql';
import { env } from '@quest-app/shared-env';
import { UserService } from './user.service';

describe('UserService', () => {
  let service: UserService;
  let prisma: {
    user: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    quest: {
      count: jest.Mock;
    };
    userCredentials: {
      upsert: jest.Mock;
    };
    $transaction: jest.Mock;
  };
  let tx: {
    user: {
      create: jest.Mock;
      delete: jest.Mock;
    };
    userCredentials: {
      create: jest.Mock;
      deleteMany: jest.Mock;
    };
  };

  beforeEach(async () => {
    tx = {
      user: {
        create: jest.fn(),
        delete: jest.fn(),
      },
      userCredentials: {
        create: jest.fn(),
        deleteMany: jest.fn(),
      },
    };

    prisma = {
      user: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      quest: {
        count: jest.fn(),
      },
      userCredentials: {
        upsert: jest.fn(),
      },
      $transaction: jest.fn(async (arg: unknown) => {
        if (typeof arg === 'function') {
          return (arg as (trx: typeof tx) => unknown)(tx);
        }

        if (Array.isArray(arg)) {
          return Promise.all(arg);
        }

        throw new Error('Unsupported transaction mock input');
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        {
          provide: PRISMA,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('listUsersPage should return items and totalCount from parallel read queries', async () => {
    const rows = [{ id: 'u10', email: 'page@b.com' }];
    prisma.user.findMany.mockResolvedValue(rows);
    prisma.user.count.mockResolvedValue(25);

    await expect(
      service.listUsersPage({
        skip: 20,
        take: 10,
        where: { role: Role.ADMIN },
        orderBy: [{ email: 'desc' }],
      }),
    ).resolves.toEqual({ items: rows, totalCount: 25 });

    expect(prisma.user.findMany).toHaveBeenCalledWith({
      skip: 20,
      take: 10,
      where: { role: Role.ADMIN },
      orderBy: [{ email: 'desc' }],
    });
    expect(prisma.user.count).toHaveBeenCalledWith({
      where: { role: Role.ADMIN },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('listUsersPage should cap take to env.OUT_LIMIT and keep stable default ordering', async () => {
    const rows = [{ id: 'u11', email: 'limit@b.com' }];
    prisma.user.findMany.mockResolvedValue(rows);
    prisma.user.count.mockResolvedValue(1);

    await expect(
      service.listUsersPage({
        take: env.OUT_LIMIT + 100,
      }),
    ).resolves.toEqual({ items: rows, totalCount: 1 });

    expect(prisma.user.findMany).toHaveBeenCalledWith({
      skip: undefined,
      take: env.OUT_LIMIT,
      where: undefined,
      orderBy: [{ email: 'asc' }, { id: 'asc' }],
    });
    expect(prisma.user.count).toHaveBeenCalledWith({
      where: undefined,
    });
  });

  it('getUser should return user when found', async () => {
    const user = { id: 'u1', email: 'a@b.com', role: Role.USER };
    prisma.user.findUnique.mockResolvedValue(user);

    await expect(service.getUser('u1')).resolves.toEqual(user);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'u1' },
    });
  });

  it('getUser should throw when user is not found', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.getUser('missing')).rejects.toThrow('User not found');
  });

  it('adminCreateUser should create user + credentials and default role to USER', async () => {
    jest.spyOn(bcrypt, 'hash').mockResolvedValue('hashed-password' as never);
    tx.user.create.mockResolvedValue({ id: 'u1', email: 'a@b.com', role: Role.USER });
    tx.userCredentials.create.mockResolvedValue({});

    await expect(
      service.adminCreateUser({ email: 'a@b.com', userName: 'alice', password: 'p@ss' }),
    ).resolves.toEqual({ id: 'u1', email: 'a@b.com', role: Role.USER });

    expect(bcrypt.hash).toHaveBeenCalledWith('p@ss', 10);
    expect(tx.user.create).toHaveBeenCalledWith({
      data: { email: 'a@b.com', userName: 'alice', role: Role.USER },
    });
    expect(tx.userCredentials.create).toHaveBeenCalledWith({
      data: { userId: 'u1', passwordHash: 'hashed-password' },
    });
  });

  it('adminCreateUser should persist explicit role when provided', async () => {
    jest.spyOn(bcrypt, 'hash').mockResolvedValue('hashed-password' as never);
    tx.user.create.mockResolvedValue({ id: 'u2', email: 'admin@b.com', role: Role.ADMIN });
    tx.userCredentials.create.mockResolvedValue({});

    await expect(
      service.adminCreateUser({
        email: 'admin@b.com',
        userName: 'admin',
        password: 'p@ss',
        role: Role.ADMIN,
      }),
    ).resolves.toEqual({ id: 'u2', email: 'admin@b.com', role: Role.ADMIN });

    expect(tx.user.create).toHaveBeenCalledWith({
      data: { email: 'admin@b.com', userName: 'admin', role: Role.ADMIN },
    });
  });

  it('adminCreateUser should propagate credentials creation failure', async () => {
    jest.spyOn(bcrypt, 'hash').mockResolvedValue('hashed-password' as never);
    tx.user.create.mockResolvedValue({ id: 'u3', email: 'broken@b.com', role: Role.USER });
    tx.userCredentials.create.mockRejectedValue(new Error('write failed'));

    await expect(
      service.adminCreateUser({
        email: 'broken@b.com',
        userName: 'broken',
        password: 'p@ss',
      }),
    ).rejects.toThrow('write failed');

    expect(tx.user.create).toHaveBeenCalledWith({
      data: { email: 'broken@b.com', userName: 'broken', role: Role.USER },
    });
    expect(tx.userCredentials.create).toHaveBeenCalledWith({
      data: { userId: 'u3', passwordHash: 'hashed-password' },
    });
  });

  it('adminCreateUser should fail fast when password hash fails', async () => {
    jest
      .spyOn(bcrypt, 'hash')
      .mockRejectedValue(new Error('hash failed') as never);

    await expect(
      service.adminCreateUser({
        email: 'hash-fail@b.com',
        userName: 'hashfail',
        password: 'p@ss',
      }),
    ).rejects.toThrow('hash failed');

    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(tx.user.create).not.toHaveBeenCalled();
    expect(tx.userCredentials.create).not.toHaveBeenCalled();
  });

  it('adminUpdateUser should pass only defined fields', async () => {
    prisma.user.update.mockResolvedValue({ id: 'u1', email: 'updated@b.com', role: Role.ADMIN });

    await expect(
      service.adminUpdateUser({ id: 'u1', email: 'updated@b.com' }),
    ).resolves.toEqual({ id: 'u1', email: 'updated@b.com', role: Role.ADMIN });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { email: 'updated@b.com' },
    });
  });

  it('adminUpdateUser should include role when provided', async () => {
    prisma.user.update.mockResolvedValue({ id: 'u1', email: 'a@b.com', role: Role.ADMIN });

    await expect(service.adminUpdateUser({ id: 'u1', role: Role.ADMIN })).resolves.toEqual({
      id: 'u1',
      email: 'a@b.com',
      role: Role.ADMIN,
    });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { role: Role.ADMIN },
    });
  });

  it('adminUpdateUser should include both email and role when both provided', async () => {
    prisma.user.update.mockResolvedValue({
      id: 'u1',
      email: 'combo@b.com',
      role: Role.ADMIN,
    });

    await expect(
      service.adminUpdateUser({
        id: 'u1',
        email: 'combo@b.com',
        role: Role.ADMIN,
      }),
    ).resolves.toEqual({
      id: 'u1',
      email: 'combo@b.com',
      role: Role.ADMIN,
    });

    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { email: 'combo@b.com', role: Role.ADMIN },
    });
  });

  it('adminUpdateUser should return current user when no fields provided', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'a@b.com', role: Role.USER });

    await expect(service.adminUpdateUser({ id: 'u1' })).resolves.toEqual({
      id: 'u1',
      email: 'a@b.com',
      role: Role.USER,
    });

    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'u1' },
    });
  });

  it('adminUpdateUser should ignore non-string fields and return current user', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'a@b.com', role: Role.USER });

    await expect(
      service.adminUpdateUser({ id: 'u1', email: 123 as unknown as string }),
    ).resolves.toEqual({
      id: 'u1',
      email: 'a@b.com',
      role: Role.USER,
    });

    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'u1' },
    });
  });

  it('adminResetPassword should hash and upsert credentials', async () => {
    jest.spyOn(bcrypt, 'hash').mockResolvedValue('new-hash' as never);
    prisma.userCredentials.upsert.mockResolvedValue({});

    await expect(
      service.adminResetPassword({ userId: 'u1', newPassword: 'new-pass' }),
    ).resolves.toBe(true);

    expect(bcrypt.hash).toHaveBeenCalledWith('new-pass', 10);
    expect(prisma.userCredentials.upsert).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      update: { passwordHash: 'new-hash' },
      create: { userId: 'u1', passwordHash: 'new-hash' },
    });
  });

  it('adminResetPassword should propagate upsert failure', async () => {
    jest.spyOn(bcrypt, 'hash').mockResolvedValue('new-hash' as never);
    prisma.userCredentials.upsert.mockRejectedValue(new Error('upsert failed'));

    await expect(
      service.adminResetPassword({ userId: 'u1', newPassword: 'new-pass' }),
    ).rejects.toThrow('upsert failed');
  });

  it('adminResetPassword should fail fast when hash fails', async () => {
    jest.spyOn(bcrypt, 'hash').mockRejectedValue(new Error('hash failed') as never);

    await expect(
      service.adminResetPassword({ userId: 'u1', newPassword: 'new-pass' }),
    ).rejects.toThrow('hash failed');

    expect(prisma.userCredentials.upsert).not.toHaveBeenCalled();
  });

  it('adminDeleteUser should throw when user authored quests', async () => {
    prisma.quest.count.mockResolvedValue(2);

    await expect(service.adminDeleteUser('u1')).rejects.toThrow(
      'Cannot delete user: user is author of 2 quest(s). Reassign or delete quests first.',
    );

    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it('adminDeleteUser should delete user when no authored quests', async () => {
    prisma.quest.count.mockResolvedValue(0);
    prisma.user.delete.mockResolvedValue({ id: 'u1' });

    await expect(service.adminDeleteUser('u1')).resolves.toBe(true);

    expect(prisma.quest.count).toHaveBeenCalledWith({ where: { authorId: 'u1' } });
    expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 'u1' } });
  });

  it('adminDeleteUser should propagate authored quests count failure', async () => {
    prisma.quest.count.mockRejectedValue(new Error('count failed'));

    await expect(service.adminDeleteUser('u1')).rejects.toThrow('count failed');

    expect(prisma.user.delete).not.toHaveBeenCalled();
  });

  it('adminDeleteUser should propagate user delete failure', async () => {
    prisma.quest.count.mockResolvedValue(0);
    prisma.user.delete.mockRejectedValue(new Error('delete failed'));

    await expect(service.adminDeleteUser('u1')).rejects.toThrow('delete failed');

    expect(prisma.quest.count).toHaveBeenCalledWith({ where: { authorId: 'u1' } });
    expect(prisma.user.delete).toHaveBeenCalledWith({ where: { id: 'u1' } });
  });
});
