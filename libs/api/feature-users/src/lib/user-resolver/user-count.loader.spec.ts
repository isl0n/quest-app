import { UserCountLoader } from './user-count.loader';

describe('UserCountLoader', () => {
  let loader: UserCountLoader;

  let prisma: {
    user: {
      findMany: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      user: {
        findMany: jest.fn(),
      },
    };

    loader = new UserCountLoader(prisma as never);
  });

  it('should batch pending user ids into one findMany query', async () => {
    prisma.user.findMany.mockResolvedValue([
      {
        id: 'user-1',
        _count: {
          results: 3,
          archivedResults: 1,
          authoredQuests: 2,
        },
      },
      {
        id: 'user-2',
        _count: {
          results: 0,
          archivedResults: 4,
          authoredQuests: 1,
        },
      },
    ]);

    const [count1, count2] = await Promise.all([
      loader.load('user-1'),
      loader.load('user-2'),
    ]);

    expect(prisma.user.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.user.findMany).toHaveBeenCalledWith({
      where: {
        id: {
          in: ['user-1', 'user-2'],
        },
      },
      select: {
        id: true,
        _count: {
          select: {
            results: true,
            archivedResults: true,
            authoredQuests: true,
          },
        },
      },
    });
    expect(count1).toEqual({
      results: 3,
      archivedResults: 1,
      authoredQuests: 2,
    });
    expect(count2).toEqual({
      results: 0,
      archivedResults: 4,
      authoredQuests: 1,
    });
  });

  it('should reuse the same cached promise for duplicate user ids', async () => {
    prisma.user.findMany.mockResolvedValue([
      {
        id: 'user-1',
        _count: {
          results: 2,
          archivedResults: 5,
          authoredQuests: 1,
        },
      },
    ]);

    const promiseA = loader.load('user-1');
    const promiseB = loader.load('user-1');

    expect(promiseA).toBe(promiseB);

    await expect(Promise.all([promiseA, promiseB])).resolves.toEqual([
      {
        results: 2,
        archivedResults: 5,
        authoredQuests: 1,
      },
      {
        results: 2,
        archivedResults: 5,
        authoredQuests: 1,
      },
    ]);
    expect(prisma.user.findMany).toHaveBeenCalledTimes(1);
  });

  it('should fallback to zero counts when the row is missing', async () => {
    prisma.user.findMany.mockResolvedValue([]);

    await expect(loader.load('missing-user')).resolves.toEqual({
      results: 0,
      archivedResults: 0,
      authoredQuests: 0,
    });
  });

  it('should clear failed entries from cache so the next call can retry', async () => {
    prisma.user.findMany
      .mockRejectedValueOnce(new Error('db failed'))
      .mockResolvedValueOnce([
        {
          id: 'user-1',
          _count: {
            results: 7,
            archivedResults: 2,
            authoredQuests: 3,
          },
        },
      ]);

    await expect(loader.load('user-1')).rejects.toThrow('db failed');
    await expect(loader.load('user-1')).resolves.toEqual({
      results: 7,
      archivedResults: 2,
      authoredQuests: 3,
    });

    expect(prisma.user.findMany).toHaveBeenCalledTimes(2);
  });
});
