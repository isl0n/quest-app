import { ConflictException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { PRISMA } from '@quest-app/api-data-access-prisma';
import { GqlAuthGuard, RolesGuard, ROLES_KEY } from '@quest-app/api-util-authz';
import { SortOrder } from '@quest-app/api-data-access-prisma/gql';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import { env } from '@quest-app/shared-env';
import type { GraphQLResolveInfo } from 'graphql';
import { QuestOrderField } from '../dto/quest-crud.dto';
import { QuestImportService } from '../quest-import-service/quest-import.service';
import { QuestService } from '../quest-service/quest.service';
import { QuestResolver } from './quest.resolver';

function createPrismaUniqueConflictError(): Error & { code: string } {
  const error = new Error(
    'Unique constraint failed on the fields: (`title`)',
  ) as Error & { code: string };

  Object.setPrototypeOf(error, Prisma.PrismaClientKnownRequestError.prototype);
  error.code = 'P2002';

  return error;
}

function createQuestRow(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'quest-1',
    title: 'Quest 1',
    description: 'Desc 1',
    authorId: 'admin-1',
    createdAt: new Date('2026-03-08T10:00:00.000Z'),
    isDraft: false,
    author: {
      id: 'admin-1',
      email: 'admin@quest.app',
      userName: 'admin',
      role: 'ADMIN',
    },
    _count: {
      questions: 3,
      results: 2,
      resultArchive: 1,
    },
    ...overrides,
  };
}

function createInfo(selection: Record<string, unknown>): GraphQLResolveInfo {
  const toSelectionSet = (
    tree: Record<string, unknown> | undefined,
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
            : undefined,
      })),
    };
  };

  return {
    fieldNodes: [
      {
        kind: 'Field',
        name: { value: 'field' },
        selectionSet: toSelectionSet(selection),
      },
    ],
    fragments: {},
  } as unknown as GraphQLResolveInfo;
}

describe('QuestResolver', () => {
  let resolver: QuestResolver;

  let prisma: {
    quest: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  let questService: {
    questPassStatus: jest.Mock;
    questForPass: jest.Mock;
    passQuest: jest.Mock;
  };

  let questImportService: {
    preview: jest.Mock;
    import: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      quest: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    questService = {
      questPassStatus: jest.fn(),
      questForPass: jest.fn(),
      passQuest: jest.fn(),
    };

    questImportService = {
      preview: jest.fn(),
      import: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestResolver,
        { provide: PRISMA, useValue: prisma },
        { provide: QuestService, useValue: questService },
        { provide: QuestImportService, useValue: questImportService },
      ],
    }).compile();

    resolver = module.get(QuestResolver);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });

  it('should keep USER/ADMIN read guards and ADMIN-only mutation guards', () => {
    const userAdminMethods = [
      QuestResolver.prototype.questsPage,
      QuestResolver.prototype.quest,
      QuestResolver.prototype.questPassStatus,
      QuestResolver.prototype.questForPass,
      QuestResolver.prototype.questPass,
    ];
    const adminOnlyMethods = [
      QuestResolver.prototype.questCreate,
      QuestResolver.prototype.questUpdate,
      QuestResolver.prototype.questDelete,
      QuestResolver.prototype.questImportPreview,
      QuestResolver.prototype.questImport,
    ];

    for (const method of [...userAdminMethods, ...adminOnlyMethods]) {
      expect(Reflect.getMetadata(GUARDS_METADATA, method)).toEqual([
        GqlAuthGuard,
        RolesGuard,
      ]);
    }

    for (const method of userAdminMethods) {
      expect(Reflect.getMetadata(ROLES_KEY, method)).toEqual([
        'USER',
        'ADMIN',
      ]);
    }

    for (const method of adminOnlyMethods) {
      expect(Reflect.getMetadata(ROLES_KEY, method)).toEqual(['ADMIN']);
    }
  });

  it('questsPage should use parallel read queries with default order and USER scope', async () => {
    const items = [createQuestRow()];

    prisma.quest.findMany.mockResolvedValue(items);
    prisma.quest.count.mockResolvedValue(7);
    await expect(
      resolver.questsPage(null, {
        id: 'user-1',
        email: 'user@quest.app',
        role: 'USER',
      }),
    ).resolves.toEqual({
      items: [
        {
          id: 'quest-1',
          title: 'Quest 1',
          description: 'Desc 1',
          authorId: 'admin-1',
          createdAt: new Date('2026-03-08T10:00:00.000Z'),
          isDraft: false,
          author: {
            id: 'admin-1',
            email: 'admin@quest.app',
            userName: 'admin',
            role: 'ADMIN',
          },
          _count: {
            questions: 3,
            results: 2,
            resultArchive: 1,
          },
        },
      ],
      totalCount: 7,
    });

    expect(prisma.quest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ title: 'asc' }],
        where: { isDraft: false },
      }),
    );
    expect(prisma.quest.count).toHaveBeenCalledWith({
      where: { isDraft: false },
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('questsPage should apply args, clamp take and allow custom orderBy', async () => {
    const items = [createQuestRow({ id: 'quest-2' })];

    prisma.quest.findMany.mockResolvedValue(items);
    prisma.quest.count.mockResolvedValue(4);
    await expect(
      resolver.questsPage(
        {
          skip: 10,
          take: env.OUT_LIMIT + 50,
          filter: { titleContains: 'Quest' },
          orderBy: [{ field: QuestOrderField.Title, direction: SortOrder.desc }],
        },
        { id: 'user-1', email: 'user@quest.app', role: 'USER' },
      ),
    ).resolves.toEqual({
      items: [
        expect.objectContaining({
          id: 'quest-2',
          title: 'Quest 1',
        }),
      ],
      totalCount: 4,
    });

    expect(prisma.quest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: env.OUT_LIMIT,
        where: {
          AND: [
            { isDraft: false },
            { title: { contains: 'Quest', mode: 'insensitive' } },
          ],
        },
        orderBy: [{ title: 'desc' }],
      }),
    );
    expect(prisma.quest.count).toHaveBeenCalledWith({
      where: {
        AND: [
          { isDraft: false },
          { title: { contains: 'Quest', mode: 'insensitive' } },
        ],
      },
    });
  });

  it('quest should hide drafts for USER', async () => {
    prisma.quest.findUnique.mockResolvedValue(createQuestRow({ isDraft: true }));

    await expect(
      resolver.quest('quest-1', {
        id: 'user-1',
        email: 'user@quest.app',
        role: 'USER',
      }),
    ).rejects.toThrow('Quest not found');
  });

  it('quest should return draft for ADMIN', async () => {
    prisma.quest.findUnique.mockResolvedValue(createQuestRow({ isDraft: true }));

    const result = await resolver.quest('quest-1', {
      id: 'admin-1',
      email: 'admin@quest.app',
      role: 'ADMIN',
    });

    expect(prisma.quest.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'quest-1' } }),
    );
    expect(result).toEqual(
      expect.objectContaining({ id: 'quest-1', isDraft: true }),
    );
  });

  it('questsPage should request only selected quest relations for items', async () => {
    const items = [
      createQuestRow({
        _count: {
          questions: 3,
        },
      }),
    ];

    prisma.quest.findMany.mockResolvedValue(items);
    prisma.quest.count.mockResolvedValue(1);
    await resolver.questsPage(
      null,
      {
        id: 'user-1',
        email: 'user@quest.app',
        role: 'USER',
      },
      createInfo({
        items: {
          id: true,
          title: true,
          author: {
            id: true,
            userName: true,
          },
          _count: {
            questions: true,
          },
        },
        totalCount: true,
      }),
    );

    expect(prisma.quest.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        include: {
          author: true,
          _count: {
            select: {
              questions: true,
            },
          },
        },
      }),
    );
  });

  it('questCreate should skip relation include when mutation selection uses only scalars', async () => {
    const created = {
      id: 'quest-1',
      title: 'My quest',
      description: 'Desc',
      authorId: 'admin-1',
      createdAt: new Date('2026-03-08T10:00:00.000Z'),
      isDraft: true,
    };
    prisma.quest.findFirst.mockResolvedValue(null);
    prisma.quest.create.mockResolvedValue(created);

    await resolver.questCreate(
      { title: 'My quest', description: 'Desc' },
      { id: 'admin-1', email: 'admin@quest.app', role: 'ADMIN' },
      createInfo({
        id: true,
        title: true,
        createdAt: true,
        isDraft: true,
      }),
    );

    expect(prisma.quest.create).toHaveBeenCalledWith({
      data: {
        title: 'My quest',
        description: 'Desc',
        isDraft: true,
        author: { connect: { id: 'admin-1' } },
      },
    });
  });

  it('questCreate should create draft, trim title and set author to current user', async () => {
    const created = createQuestRow({ title: 'My quest' });
    prisma.quest.findFirst.mockResolvedValue(null);
    prisma.quest.create.mockResolvedValue(created);

    const result = await resolver.questCreate(
      { title: '  My quest  ', description: 'Desc' },
      { id: 'admin-1', email: 'admin@quest.app', role: 'ADMIN' },
    );

    expect(prisma.quest.findFirst).toHaveBeenCalledWith({
      where: {
        title: {
          equals: 'My quest',
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
      },
    });
    expect(prisma.quest.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          title: 'My quest',
          description: 'Desc',
          isDraft: true,
          author: { connect: { id: 'admin-1' } },
        },
      }),
    );
    expect(result).toEqual(
      expect.objectContaining({ id: 'quest-1', title: 'My quest' }),
    );
  });

  it('questCreate should reject duplicate title ignoring case', async () => {
    prisma.quest.findFirst.mockResolvedValue({ id: 'quest-2' });

    await expect(
      resolver.questCreate(
        { title: 'mY qUeSt', description: 'Desc' },
        { id: 'admin-1', email: 'admin@quest.app', role: 'ADMIN' },
      ),
    ).rejects.toThrow('Quest title already exists');

    expect(prisma.quest.create).not.toHaveBeenCalled();
  });

  it('questCreate should remap Prisma unique-title conflicts to ConflictException', async () => {
    prisma.quest.findFirst.mockResolvedValue(null);
    prisma.quest.create.mockRejectedValue(createPrismaUniqueConflictError());

    await expect(
      resolver.questCreate(
        { title: 'My quest', description: 'Desc' },
        { id: 'admin-1', email: 'admin@quest.app', role: 'ADMIN' },
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    await expect(
      resolver.questCreate(
        { title: 'My quest', description: 'Desc' },
        { id: 'admin-1', email: 'admin@quest.app', role: 'ADMIN' },
      ),
    ).rejects.toThrow('Quest title already exists');
  });

  it('questUpdate should call update with normalized title and data', async () => {
    const updated = createQuestRow({ title: 'Updated', isDraft: false });
    prisma.quest.findFirst.mockResolvedValue(null);
    prisma.quest.update.mockResolvedValue(updated);

    const result = await resolver.questUpdate('quest-1', {
      title: '  Updated  ',
      isDraft: false,
    });

    expect(prisma.quest.findFirst).toHaveBeenCalledWith({
      where: {
        title: {
          equals: 'Updated',
          mode: 'insensitive',
        },
        NOT: {
          id: 'quest-1',
        },
      },
      select: {
        id: true,
      },
    });
    expect(prisma.quest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'quest-1' },
        data: { title: 'Updated', isDraft: false },
      }),
    );
    expect(result).toEqual(
      expect.objectContaining({ id: 'quest-1', title: 'Updated' }),
    );
  });

  it('questUpdate should reject duplicate title from another quest ignoring case', async () => {
    prisma.quest.findFirst.mockResolvedValue({ id: 'quest-2' });

    await expect(
      resolver.questUpdate('quest-1', {
        title: 'uPdAtEd',
      }),
    ).rejects.toThrow('Quest title already exists');

    expect(prisma.quest.update).not.toHaveBeenCalled();
  });

  it('questUpdate should remap Prisma unique-title conflicts to ConflictException', async () => {
    prisma.quest.findFirst.mockResolvedValue(null);
    prisma.quest.update.mockRejectedValue(createPrismaUniqueConflictError());

    await expect(
      resolver.questUpdate('quest-1', {
        title: 'Updated',
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    await expect(
      resolver.questUpdate('quest-1', {
        title: 'Updated',
      }),
    ).rejects.toThrow('Quest title already exists');
  });

  it('questDelete should call delete by id', async () => {
    const removed = createQuestRow();
    prisma.quest.delete.mockResolvedValue(removed);

    const result = await resolver.questDelete('quest-1');

    expect(prisma.quest.delete).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'quest-1' } }),
    );
    expect(result).toEqual(expect.objectContaining({ id: 'quest-1' }));
  });

  it('questPassStatus should delegate to service', async () => {
    const expected = {
      questId: 'quest-1',
      canStart: true,
      status: 'AVAILABLE',
      persistedOnComplete: true,
      existingResultId: null,
    };
    questService.questPassStatus.mockResolvedValue(expected);

    const result = await resolver.questPassStatus(
      'quest-1',
      { id: 'user-1', email: 'user@quest.app', role: 'USER' },
    );

    expect(questService.questPassStatus).toHaveBeenCalledWith('quest-1', {
      id: 'user-1',
      email: 'user@quest.app',
      role: 'USER',
    });
    expect(result).toBe(expected);
  });

  it('questForPass should delegate to service', async () => {
    const expected = {
      id: 'quest-1',
      title: 'Quest',
      description: 'Desc',
      questions: [],
    };
    questService.questForPass.mockResolvedValue(expected);

    const result = await resolver.questForPass(
      'quest-1',
      { id: 'user-1', email: 'user@quest.app', role: 'USER' },
    );

    expect(questService.questForPass).toHaveBeenCalledWith('quest-1', {
      id: 'user-1',
      email: 'user@quest.app',
      role: 'USER',
    });
    expect(result).toBe(expected);
  });

  it('questPass should delegate to service', async () => {
    const input = { questId: 'quest-1', answers: [] };
    const expected = {
      questResultId: 'result-1',
      persisted: true,
      score: 2,
      total: 3,
    };
    questService.passQuest.mockResolvedValue(expected);

    const result = await resolver.questPass(input as never, {
      id: 'user-1',
      email: 'user@quest.app',
      role: 'USER',
    } as never);

    expect(questService.passQuest).toHaveBeenCalledWith(input, {
      id: 'user-1',
      email: 'user@quest.app',
      role: 'USER',
    });
    expect(result).toBe(expected);
  });

  it('questImportPreview should delegate to import service', async () => {
    questImportService.preview.mockResolvedValue({
      valid: true,
      questsCount: 1,
      questionsCount: 2,
      answersCount: 4,
      errors: [],
      warnings: [],
      preview: [],
    });

    await expect(
      resolver.questImportPreview({ content: '{"version":1,"quests":[]}' }),
    ).resolves.toEqual(
      expect.objectContaining({
        valid: true,
        questsCount: 1,
      }),
    );

    expect(questImportService.preview).toHaveBeenCalledWith({
      content: '{"version":1,"quests":[]}',
    });
  });

  it('questImport should map imported quests through GraphQL shape', async () => {
    questImportService.import.mockResolvedValue({
      importedCount: 1,
      quests: [createQuestRow()],
    });

    const result = await resolver.questImport(
      { content: '{"version":1,"quests":[]}' },
      { id: 'admin-1', email: 'admin@quest.app', role: 'ADMIN' },
      createInfo({
        importedCount: true,
        quests: {
          id: true,
          title: true,
          author: {
            id: true,
          },
          _count: {
            questions: true,
          },
        },
      }),
    );

    expect(questImportService.import).toHaveBeenCalledWith(
      { content: '{"version":1,"quests":[]}' },
      { id: 'admin-1', email: 'admin@quest.app', role: 'ADMIN' },
      expect.objectContaining({
        author: true,
        _count: {
          select: { questions: true },
        },
      }),
    );
    expect(result).toEqual({
      importedCount: 1,
      quests: [
        expect.objectContaining({
          id: 'quest-1',
          title: 'Quest 1',
          author: expect.objectContaining({ id: 'admin-1' }),
          _count: expect.objectContaining({ questions: 3 }),
        }),
      ],
    });
  });
});
