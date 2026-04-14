import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import type { GraphQLResolveInfo } from 'graphql';

import { PRISMA } from '@quest-app/api-data-access-prisma';
import { SortOrder } from '@quest-app/api-data-access-prisma/gql';
import {
  GqlAuthGuard,
  ROLES_KEY,
  type RequestUser,
  RolesGuard
} from '@quest-app/api-util-authz';
import { env } from '@quest-app/shared-env';

import {
  QuestResultArchiveOrderField,
  QuestResultOrderField
} from '../dto/quest-result.dto';
import { QuestResultResolver } from './quest-result.resolver';

function createInfo(selection: Record<string, unknown>): GraphQLResolveInfo {
  const toSelectionSet = (
    tree: Record<string, unknown> | undefined
  ): { selections: Array<Record<string, unknown>> } | undefined => {
    if (!tree || Object.keys(tree).length === 0) {
      return undefined;
    }

    return {
      selections: Object.entries(tree).map(([name, nested]) => ({
        kind: 'Field',
        name: { value: name },
        selectionSet:
          nested && typeof nested === 'object'
            ? toSelectionSet(nested as Record<string, unknown>)
            : undefined
      }))
    };
  };

  return {
    fieldNodes: [
      {
        kind: 'Field',
        name: { value: 'field' },
        selectionSet: toSelectionSet(selection)
      }
    ],
    fragments: {}
  } as unknown as GraphQLResolveInfo;
}

describe('QuestResultResolver', () => {
  let resolver: QuestResultResolver;
  let prisma: {
    questResult: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    questResultArchive: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      count: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      questResult: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
        count: jest.fn()
      },
      questResultArchive: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        count: jest.fn()
      },
      $transaction: jest.fn()
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestResultResolver,
        {
          provide: PRISMA,
          useValue: prisma
        }
      ]
    }).compile();

    resolver = module.get<QuestResultResolver>(QuestResultResolver);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });

  it('should keep ownership reads on USER+ADMIN and archive creation on ADMIN only', () => {
    const userAdminMethods = [
      QuestResultResolver.prototype.questResultsPage,
      QuestResultResolver.prototype.questResult,
      QuestResultResolver.prototype.questResultArchivesPage,
      QuestResultResolver.prototype.questResultArchive,
      QuestResultResolver.prototype.myQuestResults,
      QuestResultResolver.prototype.myQuestResultArchives,
      QuestResultResolver.prototype.myQuestTotalResults
    ];
    const adminOnlyMethods = [
      QuestResultResolver.prototype.questResultArchiveCreate
    ];

    for (const method of [...userAdminMethods, ...adminOnlyMethods]) {
      expect(Reflect.getMetadata(GUARDS_METADATA, method)).toEqual([
        GqlAuthGuard,
        RolesGuard
      ]);
    }

    for (const method of userAdminMethods) {
      expect(Reflect.getMetadata(ROLES_KEY, method)).toEqual(['USER', 'ADMIN']);
    }

    for (const method of adminOnlyMethods) {
      expect(Reflect.getMetadata(ROLES_KEY, method)).toEqual(['ADMIN']);
    }
  });

  it('questResultsPage should use parallel read queries with the same where scope for USER', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    const items = [{ id: 'qr-1' }];

    prisma.questResult.findMany.mockResolvedValue(items);
    prisma.questResult.count.mockResolvedValue(7);
    await expect(
      resolver.questResultsPage(user, {
        skip: 2,
        take: env.OUT_LIMIT + 25,
        filter: { questId: 'quest-1', scoreMin: 3 },
        orderBy: [
          { field: QuestResultOrderField.Score, direction: SortOrder.asc }
        ]
      })
    ).resolves.toEqual({ items, totalCount: 7 });

    expect(prisma.questResult.findMany).toHaveBeenCalledWith({
      include: { user: true, quest: true },
      skip: 2,
      take: env.OUT_LIMIT,
      where: {
        AND: [
          { userId: 'user-1' },
          { questId: 'quest-1' },
          { score: { gte: 3 } }
        ]
      },
      orderBy: [{ score: 'asc' }]
    });
    expect(prisma.questResult.count).toHaveBeenCalledWith({
      where: {
        AND: [
          { userId: 'user-1' },
          { questId: 'quest-1' },
          { score: { gte: 3 } }
        ]
      }
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('questResultsPage should keep ADMIN visibility and default order', async () => {
    const admin = { id: 'admin-1', role: 'ADMIN' } as RequestUser;
    const items = [{ id: 'qr-2' }];

    prisma.questResult.findMany.mockResolvedValue(items);
    prisma.questResult.count.mockResolvedValue(3);
    await expect(
      resolver.questResultsPage(admin, {
        take: 5,
        filter: { userId: 'user-2', scoreMax: 9 }
      })
    ).resolves.toEqual({ items, totalCount: 3 });

    expect(prisma.questResult.findMany).toHaveBeenCalledWith({
      include: { user: true, quest: true },
      skip: undefined,
      take: 5,
      where: {
        AND: [{ score: { lte: 9 } }, { userId: 'user-2' }]
      },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }]
    });
    expect(prisma.questResult.count).toHaveBeenCalledWith({
      where: {
        AND: [{ score: { lte: 9 } }, { userId: 'user-2' }]
      }
    });
  });

  it('questResultsPage should request only selected quest-result relations for items', async () => {
    const admin = { id: 'admin-1', role: 'ADMIN' } as RequestUser;
    prisma.questResult.findMany.mockResolvedValue([]);
    prisma.questResult.count.mockResolvedValue(0);
    await resolver.questResultsPage(
      admin,
      {
        filter: { questId: 'quest-1' }
      },
      createInfo({
        items: {
          id: true,
          score: true,
          user: {
            id: true,
            userName: true
          }
        },
        totalCount: true
      })
    );

    expect(prisma.questResult.findMany).toHaveBeenCalledWith({
      include: {
        user: {
          select: {
            id: true,
            userName: true
          }
        }
      },
      skip: undefined,
      take: undefined,
      where: { questId: 'quest-1' },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }]
    });
  });

  it('questResultsPage should ignore admin-only userId filters for USER callers', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    prisma.questResult.findMany.mockResolvedValue([]);
    prisma.questResult.count.mockResolvedValue(0);
    await resolver.questResultsPage(user, {
      filter: {
        questId: 'quest-1',
        userId: 'other-user'
      }
    });

    expect(prisma.questResult.findMany).toHaveBeenCalledWith({
      include: { user: true, quest: true },
      skip: undefined,
      take: undefined,
      where: {
        AND: [{ userId: 'user-1' }, { questId: 'quest-1' }]
      },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }]
    });
    expect(prisma.questResult.count).toHaveBeenCalledWith({
      where: {
        AND: [{ userId: 'user-1' }, { questId: 'quest-1' }]
      }
    });
  });

  it('questResult should throw when record is missing', async () => {
    prisma.questResult.findUnique.mockResolvedValue(null);

    await expect(
      resolver.questResult('missing-id', {
        id: 'admin-1',
        role: 'ADMIN'
      } as RequestUser)
    ).rejects.toThrow('QuestResult not found');
  });

  it('questResult should request relations for GraphQL non-null fields', async () => {
    prisma.questResult.findUnique.mockResolvedValue({
      id: 'qr-1',
      userId: 'user-1'
    });

    await resolver.questResult('qr-1', {
      id: 'admin-1',
      role: 'ADMIN'
    } as RequestUser);

    expect(prisma.questResult.findUnique).toHaveBeenCalledWith({
      where: { id: 'qr-1' },
      include: { user: true, quest: true }
    });
  });

  it('questResult should throw forbidden for non-admin foreign result', async () => {
    prisma.questResult.findUnique.mockResolvedValue({
      id: 'qr-1',
      userId: 'owner-1'
    });

    await expect(
      resolver.questResult('qr-1', {
        id: 'user-1',
        role: 'USER'
      } as RequestUser)
    ).rejects.toThrow('Forbidden');
  });

  it('questResult should return record for ADMIN', async () => {
    const qr = { id: 'qr-1', userId: 'owner-1' };
    prisma.questResult.findUnique.mockResolvedValue(qr);

    await expect(
      resolver.questResult('qr-1', {
        id: 'admin-1',
        role: 'ADMIN'
      } as RequestUser)
    ).resolves.toBe(qr);
  });

  it('questResult should return own record for USER', async () => {
    const qr = { id: 'qr-1', userId: 'user-1' };
    prisma.questResult.findUnique.mockResolvedValue(qr);

    await expect(
      resolver.questResult('qr-1', {
        id: 'user-1',
        role: 'USER'
      } as RequestUser)
    ).resolves.toBe(qr);
  });

  it('questResultArchiveCreate should throw when source result missing', async () => {
    prisma.questResult.findUnique.mockResolvedValue(null);

    await expect(
      resolver.questResultArchiveCreate({ questResultId: 'missing-id' }, {
        id: 'admin-1',
        role: 'ADMIN'
      } as RequestUser)
    ).rejects.toThrow('QuestResult not found');
  });

  it('questResultArchiveCreate should archive and delete in transaction', async () => {
    const qr = {
      id: 'qr-1',
      userId: 'user-1',
      questId: 'quest-1',
      score: 7,
      completedAt: new Date('2026-01-01T00:00:00.000Z')
    };
    const archived = { id: 'arc-1' };

    prisma.questResult.findUnique.mockResolvedValue(qr);

    const tx = {
      questResultArchive: { create: jest.fn().mockResolvedValue(archived) },
      questResult: { delete: jest.fn().mockResolvedValue(undefined) }
    };
    prisma.$transaction.mockImplementation(async (cb) => cb(tx));

    const result = await resolver.questResultArchiveCreate(
      { questResultId: 'qr-1' },
      { id: 'admin-1', role: 'ADMIN' } as RequestUser
    );

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.questResultArchive.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        questId: 'quest-1',
        score: 7,
        completedAt: qr.completedAt,
        archivedById: 'admin-1',
        reason: null
      },
      include: { user: true, quest: true, archivedBy: true }
    });
    expect(tx.questResult.delete).toHaveBeenCalledWith({
      where: { id: 'qr-1' }
    });
    expect(result).toBe(archived);
  });

  it('questResultArchiveCreate should store provided reason', async () => {
    const qr = {
      id: 'qr-1',
      userId: 'user-1',
      questId: 'quest-1',
      score: 7,
      completedAt: new Date('2026-01-01T00:00:00.000Z')
    };
    const archived = { id: 'arc-1' };

    prisma.questResult.findUnique.mockResolvedValue(qr);

    const tx = {
      questResultArchive: { create: jest.fn().mockResolvedValue(archived) },
      questResult: { delete: jest.fn().mockResolvedValue(undefined) }
    };
    prisma.$transaction.mockImplementation(async (cb) => cb(tx));

    await resolver.questResultArchiveCreate(
      { questResultId: 'qr-1', reason: 'wrong submission' },
      { id: 'admin-1', role: 'ADMIN' } as RequestUser
    );

    expect(tx.questResultArchive.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        questId: 'quest-1',
        score: 7,
        completedAt: qr.completedAt,
        archivedById: 'admin-1',
        reason: 'wrong submission'
      },
      include: { user: true, quest: true, archivedBy: true }
    });
  });

  it('questResultArchiveCreate should skip relation include when mutation selection uses only scalars', async () => {
    const qr = {
      id: 'qr-1',
      userId: 'user-1',
      questId: 'quest-1',
      score: 7,
      completedAt: new Date('2026-01-01T00:00:00.000Z')
    };

    prisma.questResult.findUnique.mockResolvedValue(qr);

    const tx = {
      questResultArchive: {
        create: jest.fn().mockResolvedValue({ id: 'arc-1' })
      },
      questResult: { delete: jest.fn().mockResolvedValue(undefined) }
    };
    prisma.$transaction.mockImplementation(async (cb) => cb(tx));

    await resolver.questResultArchiveCreate(
      { questResultId: 'qr-1' },
      { id: 'admin-1', role: 'ADMIN' } as RequestUser,
      createInfo({
        id: true,
        score: true,
        archivedAt: true
      })
    );

    expect(tx.questResultArchive.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        questId: 'quest-1',
        score: 7,
        completedAt: qr.completedAt,
        archivedById: 'admin-1',
        reason: null
      }
    });
  });

  it('questResultArchivesPage should use parallel read queries with the same where scope for USER', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    const items = [{ id: 'arc-1' }];

    prisma.questResultArchive.findMany.mockResolvedValue(items);
    prisma.questResultArchive.count.mockResolvedValue(4);
    await expect(
      resolver.questResultArchivesPage(user, {
        skip: 2,
        take: env.OUT_LIMIT + 20,
        filter: { questId: 'quest-1' },
        orderBy: [
          {
            field: QuestResultArchiveOrderField.CompletedAt,
            direction: SortOrder.asc
          }
        ]
      })
    ).resolves.toEqual({ items, totalCount: 4 });

    expect(prisma.questResultArchive.findMany).toHaveBeenCalledWith({
      include: { user: true, quest: true, archivedBy: true },
      skip: 2,
      take: env.OUT_LIMIT,
      where: {
        AND: [{ userId: 'user-1' }, { questId: 'quest-1' }]
      },
      orderBy: [{ completedAt: 'asc' }]
    });
    expect(prisma.questResultArchive.count).toHaveBeenCalledWith({
      where: {
        AND: [{ userId: 'user-1' }, { questId: 'quest-1' }]
      }
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('questResultArchivesPage should keep ADMIN visibility and default order', async () => {
    const admin = { id: 'admin-1', role: 'ADMIN' } as RequestUser;
    const items = [{ id: 'arc-2' }];

    prisma.questResultArchive.findMany.mockResolvedValue(items);
    prisma.questResultArchive.count.mockResolvedValue(3);
    await expect(
      resolver.questResultArchivesPage(admin, {
        take: 5,
        filter: { archivedById: 'admin-2', reasonContains: 'duplicate' }
      })
    ).resolves.toEqual({ items, totalCount: 3 });

    expect(prisma.questResultArchive.findMany).toHaveBeenCalledWith({
      include: { user: true, quest: true, archivedBy: true },
      skip: undefined,
      take: 5,
      where: {
        AND: [
          { archivedById: 'admin-2' },
          {
            reason: {
              contains: 'duplicate',
              mode: 'insensitive'
            }
          }
        ]
      },
      orderBy: [{ archivedAt: 'desc' }, { id: 'desc' }]
    });
    expect(prisma.questResultArchive.count).toHaveBeenCalledWith({
      where: {
        AND: [
          { archivedById: 'admin-2' },
          {
            reason: {
              contains: 'duplicate',
              mode: 'insensitive'
            }
          }
        ]
      }
    });
  });

  it('questResultArchivesPage should trim admin text filters and ignore blank values', async () => {
    const admin = { id: 'admin-1', role: 'ADMIN' } as RequestUser;
    prisma.questResultArchive.findMany.mockResolvedValue([]);
    prisma.questResultArchive.count.mockResolvedValue(0);
    await resolver.questResultArchivesPage(admin, {
      filter: {
        userNameContains: '  Alice  ',
        questTitleContains: ' Quest ',
        archivedByUserNameContains: '  Bob ',
        reasonContains: '   ',
      }
    });

    expect(prisma.questResultArchive.findMany).toHaveBeenCalledWith({
      include: { user: true, quest: true, archivedBy: true },
      skip: undefined,
      take: undefined,
      where: {
        AND: [
          {
            user: {
              is: {
                userName: {
                  contains: 'Alice',
                  mode: 'insensitive'
                }
              }
            }
          },
          {
            quest: {
              is: {
                title: {
                  contains: 'Quest',
                  mode: 'insensitive'
                }
              }
            }
          },
          {
            archivedBy: {
              is: {
                userName: {
                  contains: 'Bob',
                  mode: 'insensitive'
                }
              }
            }
          }
        ]
      },
      orderBy: [{ archivedAt: 'desc' }, { id: 'desc' }]
    });
    expect(prisma.questResultArchive.count).toHaveBeenCalledWith({
      where: {
        AND: [
          {
            user: {
              is: {
                userName: {
                  contains: 'Alice',
                  mode: 'insensitive'
                }
              }
            }
          },
          {
            quest: {
              is: {
                title: {
                  contains: 'Quest',
                  mode: 'insensitive'
                }
              }
            }
          },
          {
            archivedBy: {
              is: {
                userName: {
                  contains: 'Bob',
                  mode: 'insensitive'
                }
              }
            }
          }
        ]
      }
    });
  });

  it('questResultArchivesPage should request only selected archive relation subfields for items', async () => {
    const admin = { id: 'admin-1', role: 'ADMIN' } as RequestUser;
    prisma.questResultArchive.findMany.mockResolvedValue([]);
    prisma.questResultArchive.count.mockResolvedValue(0);
    await resolver.questResultArchivesPage(
      admin,
      undefined,
      createInfo({
        items: {
          id: true,
          user: {
            id: true,
            userName: true
          },
          quest: {
            id: true,
            title: true
          },
          archivedBy: {
            userName: true
          }
        },
        totalCount: true
      })
    );

    expect(prisma.questResultArchive.findMany).toHaveBeenCalledWith({
      include: {
        user: {
          select: {
            id: true,
            userName: true
          }
        },
        quest: {
          select: {
            id: true,
            title: true
          }
        },
        archivedBy: {
          select: {
            userName: true
          }
        }
      },
      skip: undefined,
      take: undefined,
      where: {},
      orderBy: [{ archivedAt: 'desc' }, { id: 'desc' }]
    });
  });

  it('questResultArchivesPage should ignore admin-only archive filters for USER callers', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    prisma.questResultArchive.findMany.mockResolvedValue([]);
    prisma.questResultArchive.count.mockResolvedValue(0);
    await resolver.questResultArchivesPage(user, {
      filter: {
        questId: 'quest-1',
        userId: 'other-user',
        userNameContains: 'Alice',
        questTitleContains: 'Quest',
        archivedById: 'admin-2',
        archivedByUserNameContains: 'Bob',
        reasonContains: 'duplicate'
      }
    });

    expect(prisma.questResultArchive.findMany).toHaveBeenCalledWith({
      include: { user: true, quest: true, archivedBy: true },
      skip: undefined,
      take: undefined,
      where: {
        AND: [{ userId: 'user-1' }, { questId: 'quest-1' }]
      },
      orderBy: [{ archivedAt: 'desc' }, { id: 'desc' }]
    });
    expect(prisma.questResultArchive.count).toHaveBeenCalledWith({
      where: {
        AND: [{ userId: 'user-1' }, { questId: 'quest-1' }]
      }
    });
  });

  it('questResultArchive should throw when archive missing', async () => {
    prisma.questResultArchive.findUnique.mockResolvedValue(null);

    await expect(
      resolver.questResultArchive('missing-id', {
        id: 'admin-1',
        role: 'ADMIN'
      } as RequestUser)
    ).rejects.toThrow('QuestResultArchive not found');
  });

  it('questResultArchive should throw forbidden for non-admin foreign archive', async () => {
    prisma.questResultArchive.findUnique.mockResolvedValue({
      id: 'arc-1',
      userId: 'owner-1'
    });

    await expect(
      resolver.questResultArchive('arc-1', {
        id: 'user-1',
        role: 'USER'
      } as RequestUser)
    ).rejects.toThrow('Forbidden');
  });

  it('questResultArchive should return archive when found', async () => {
    const archive = { id: 'arc-1' };
    prisma.questResultArchive.findUnique.mockResolvedValue(archive);

    await expect(
      resolver.questResultArchive('arc-1', {
        id: 'admin-1',
        role: 'ADMIN'
      } as RequestUser)
    ).resolves.toBe(archive);
  });

  it('questResultArchive should return own archive for USER', async () => {
    const archive = { id: 'arc-1', userId: 'user-1' };
    prisma.questResultArchive.findUnique.mockResolvedValue(archive);

    await expect(
      resolver.questResultArchive('arc-1', {
        id: 'user-1',
        role: 'USER'
      } as RequestUser)
    ).resolves.toBe(archive);
  });

  it('myQuestResults should return only current user results', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    prisma.questResult.findMany.mockResolvedValue([]);

    await resolver.myQuestResults(user);

    expect(prisma.questResult.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
      include: { user: true, quest: true }
    });
  });

  it('myQuestResults should apply quest filter', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    prisma.questResult.findMany.mockResolvedValue([]);

    await resolver.myQuestResults(user, { questId: 'quest-1' });

    expect(prisma.questResult.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', questId: 'quest-1' },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
      include: { user: true, quest: true }
    });
  });

  it('myQuestResultArchives should return only current user archives', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    prisma.questResultArchive.findMany.mockResolvedValue([]);

    await resolver.myQuestResultArchives(user, { take: env.OUT_LIMIT + 1 });

    expect(prisma.questResultArchive.findMany).toHaveBeenCalledWith({
      take: env.OUT_LIMIT,
      where: { userId: 'user-1' },
      orderBy: [{ archivedAt: 'desc' }, { id: 'desc' }],
      include: { user: true, quest: true, archivedBy: true }
    });
  });

  it('myQuestResultArchives should apply quest filter', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    prisma.questResultArchive.findMany.mockResolvedValue([]);

    await resolver.myQuestResultArchives(user, { questId: 'quest-1', take: 2 });

    expect(prisma.questResultArchive.findMany).toHaveBeenCalledWith({
      take: 2,
      where: { userId: 'user-1', questId: 'quest-1' },
      orderBy: [{ archivedAt: 'desc' }, { id: 'desc' }],
      include: { user: true, quest: true, archivedBy: true }
    });
  });

  it('myQuestResultArchives should keep take undefined when not provided', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    prisma.questResultArchive.findMany.mockResolvedValue([]);

    await resolver.myQuestResultArchives(user);

    expect(prisma.questResultArchive.findMany).toHaveBeenCalledWith({
      take: undefined,
      where: { userId: 'user-1' },
      orderBy: [{ archivedAt: 'desc' }, { id: 'desc' }],
      include: { user: true, quest: true, archivedBy: true }
    });
  });

  it('myQuestTotalResults should merge active and archived, sort by completedAt desc and limit', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    const jan05 = new Date('2026-01-05T00:00:00.000Z');
    const jan04 = new Date('2026-01-04T00:00:00.000Z');
    const jan03 = new Date('2026-01-03T00:00:00.000Z');

    prisma.questResult.findMany.mockResolvedValue([
      {
        id: 'active-old',
        completedAt: jan03,
        userId: 'user-1',
        questId: 'q-1',
        score: 1
      },
      {
        id: 'active-new',
        completedAt: jan05,
        userId: 'user-1',
        questId: 'q-1',
        score: 2
      }
    ]);
    prisma.questResultArchive.findMany.mockResolvedValue([
      {
        id: 'arch-mid',
        completedAt: jan04,
        userId: 'user-1',
        questId: 'q-1',
        score: 3,
        user: { id: 'user-1' },
        quest: { id: 'q-1' }
      }
    ]);

    const result = await resolver.myQuestTotalResults(user, {
      take: 2,
      questId: 'q-1'
    });

    expect(prisma.questResult.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', questId: 'q-1' },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
      take: 2,
      include: { user: true, quest: true }
    });
    expect(prisma.questResultArchive.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', questId: 'q-1' },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
      take: 2,
      include: { user: true, quest: true }
    });
    expect(result).toHaveLength(2);
    expect(result.map((r) => r.id)).toEqual(['active-new', 'arch-mid']);
  });

  it('myQuestTotalResults should use default take and clamp low values to 1', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    prisma.questResult.findMany.mockResolvedValue([]);
    prisma.questResultArchive.findMany.mockResolvedValue([]);

    await resolver.myQuestTotalResults(user);
    expect(prisma.questResult.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ take: 20 })
    );
    expect(prisma.questResultArchive.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ take: 20 })
    );

    await resolver.myQuestTotalResults(user, { take: 0 });
    expect(prisma.questResult.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ take: 1 })
    );
    expect(prisma.questResultArchive.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ take: 1 })
    );
  });

  it('myQuestTotalResults should clamp high values to OUT_LIMIT', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    prisma.questResult.findMany.mockResolvedValue([]);
    prisma.questResultArchive.findMany.mockResolvedValue([]);

    await resolver.myQuestTotalResults(user, { take: env.OUT_LIMIT + 100 });

    expect(prisma.questResult.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ take: env.OUT_LIMIT })
    );
    expect(prisma.questResultArchive.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ take: env.OUT_LIMIT })
    );
  });

  it('myQuestTotalResults should request only quest relation for the current profile feed selection', async () => {
    const user = { id: 'user-1', role: 'USER' } as RequestUser;
    prisma.questResult.findMany.mockResolvedValue([]);
    prisma.questResultArchive.findMany.mockResolvedValue([]);

    await resolver.myQuestTotalResults(
      user,
      { take: 3 },
      createInfo({
        id: true,
        completedAt: true,
        score: true,
        questId: true,
        quest: {
          title: true
        }
      })
    );

    expect(prisma.questResult.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
      take: 3,
      include: {
        quest: {
          select: {
            title: true
          }
        }
      }
    });
    expect(prisma.questResultArchive.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
      take: 3,
      include: {
        quest: {
          select: {
            title: true
          }
        }
      }
    });
  });
});
