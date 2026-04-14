import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PRISMA } from '@quest-app/api-data-access-prisma';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import {
  QuestImportService,
  QUEST_IMPORT_MAX_CONTENT_BYTES,
  QUEST_IMPORT_MAX_QUESTS_PER_FILE,
} from './quest-import.service';

const ADMIN = { id: 'admin-1', email: 'admin@quest.app', role: 'ADMIN' };

describe('QuestImportService', () => {
  let service: QuestImportService;
  let prisma: {
    quest: {
      findMany: jest.Mock;
      create: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    prisma = {
      quest: {
        findMany: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestImportService,
        {
          provide: PRISMA,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<QuestImportService>(QuestImportService);
  });

  it('preview should return invalid JSON error', async () => {
    const result = await service.preview({ content: '{' });

    expect(result).toEqual({
      valid: false,
      questsCount: 0,
      questionsCount: 0,
      answersCount: 0,
      errors: [
        expect.objectContaining({
          code: 'INVALID_JSON',
          path: '$',
        }),
      ],
      warnings: [],
      preview: [],
    });
  });

  it('preview should reject payloads that exceed the byte-size limit', async () => {
    const result = await service.preview({
      content: ' '.repeat(QUEST_IMPORT_MAX_CONTENT_BYTES + 1),
    });

    expect(result).toEqual({
      valid: false,
      questsCount: 0,
      questionsCount: 0,
      answersCount: 0,
      errors: [
        expect.objectContaining({
          code: 'IMPORT_CONTENT_TOO_LARGE',
          path: '$',
        }),
      ],
      warnings: [],
      preview: [],
    });
    expect(prisma.quest.findMany).not.toHaveBeenCalled();
  });

  it('preview should report duplicate titles in file and existing DB conflicts', async () => {
    prisma.quest.findMany.mockResolvedValue([{ title: 'Existing quest' }]);

    const result = await service.preview({
      content: JSON.stringify({
        version: 1,
        quests: [
          {
            title: ' Existing quest ',
            description: 'Desc 1',
            questions: [
              {
                text: 'Q1',
                answers: [
                  { text: 'A1', isCorrect: true },
                  { text: 'A2', isCorrect: false },
                ],
              },
            ],
          },
          {
            title: 'existing quest',
            description: 'Desc 2',
            questions: [
              {
                text: 'Q2',
                answers: [
                  { text: 'B1', isCorrect: true },
                  { text: 'B2', isCorrect: false },
                ],
              },
            ],
          },
        ],
      }),
    });

    expect(prisma.quest.findMany).toHaveBeenCalledWith({
      where: {
        OR: [{ title: { equals: 'existing quest', mode: 'insensitive' } }],
      },
      select: { title: true },
    });
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'DUPLICATE_QUEST_TITLE_IN_FILE',
          path: '$.quests[0].title',
        }),
        expect.objectContaining({
          code: 'DUPLICATE_QUEST_TITLE_IN_FILE',
          path: '$.quests[1].title',
        }),
        expect.objectContaining({
          code: 'QUEST_TITLE_ALREADY_EXISTS',
          path: '$.quests[0].title',
        }),
        expect.objectContaining({
          code: 'QUEST_TITLE_ALREADY_EXISTS',
          path: '$.quests[1].title',
        }),
      ]),
    );
  });

  it('preview should reject files with too many quests', async () => {
    prisma.quest.findMany.mockResolvedValue([]);

    const quests = Array.from({ length: QUEST_IMPORT_MAX_QUESTS_PER_FILE + 1 }, (_, index) => ({
      title: `Quest ${index + 1}`,
      description: '',
      questions: [
        {
          text: `Question ${index + 1}`,
          answers: [
            { text: 'A1', isCorrect: true },
            { text: 'A2', isCorrect: false },
          ],
        },
      ],
    }));

    const result = await service.preview({
      content: JSON.stringify({
        version: 1,
        quests,
      }),
    });

    expect(result.valid).toBe(false);
    expect(result.questsCount).toBe(QUEST_IMPORT_MAX_QUESTS_PER_FILE + 1);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: 'TOO_MANY_QUESTS_IN_FILE',
          path: '$.quests',
        }),
      ]),
    );
  });

  it('preview should report empty texts, duplicate answers and missing correct answers', async () => {
    prisma.quest.findMany.mockResolvedValue([]);

    const result = await service.preview({
      content: JSON.stringify({
        version: 1,
        quests: [
          {
            title: 'Quest 1',
            description: '',
            questions: [
              {
                text: '   ',
                answers: [
                  { text: ' Same ', isCorrect: false },
                  { text: 'same', isCorrect: false },
                ],
              },
            ],
          },
        ],
      }),
    });

    expect(result.valid).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'EMPTY_QUESTION_TEXT' }),
        expect.objectContaining({ code: 'QUESTION_NEEDS_CORRECT_ANSWER' }),
        expect.objectContaining({
          code: 'DUPLICATE_ANSWER_TEXT_IN_QUESTION',
          path: '$.quests[0].questions[0].answers[0].text',
        }),
        expect.objectContaining({
          code: 'DUPLICATE_ANSWER_TEXT_IN_QUESTION',
          path: '$.quests[0].questions[0].answers[1].text',
        }),
      ]),
    );
  });

  it('import should create all quests in one transaction and force draft + authorId', async () => {
    prisma.quest.findMany.mockResolvedValue([]);

    const tx = {
      quest: {
        create: jest
          .fn()
          .mockResolvedValueOnce({
            id: 'quest-1',
            title: 'Quest 1',
            description: 'Desc 1',
            authorId: 'admin-1',
            createdAt: new Date('2026-03-28T00:00:00.000Z'),
            isDraft: true,
            author: {
              id: 'admin-1',
              email: 'admin@quest.app',
              userName: 'admin',
              role: 'ADMIN',
            },
            _count: {
              questions: 1,
              results: 0,
              resultArchive: 0,
            },
          })
          .mockResolvedValueOnce({
            id: 'quest-2',
            title: 'Quest 2',
            description: '',
            authorId: 'admin-1',
            createdAt: new Date('2026-03-28T00:00:00.000Z'),
            isDraft: true,
            author: {
              id: 'admin-1',
              email: 'admin@quest.app',
              userName: 'admin',
              role: 'ADMIN',
            },
            _count: {
              questions: 1,
              results: 0,
              resultArchive: 0,
            },
          }),
      },
    };

    prisma.$transaction.mockImplementation(async (callback: (txArg: typeof tx) => Promise<unknown>) =>
      callback(tx),
    );

    const result = await service.import(
      {
        content: JSON.stringify({
          version: 1,
          quests: [
            {
              title: ' Quest 1 ',
              description: ' Desc 1 ',
              questions: [
                {
                  text: ' Q1 ',
                  answers: [
                    { text: ' A1 ', isCorrect: true },
                    { text: ' A2 ', isCorrect: false },
                  ],
                },
              ],
            },
            {
              title: 'Quest 2',
              questions: [
                {
                  text: 'Q2',
                  answers: [
                    { text: 'B1', isCorrect: true },
                    { text: 'B2', isCorrect: true },
                  ],
                },
              ],
            },
          ],
        }),
      },
      ADMIN,
      {
        author: true,
        _count: {
          select: {
            questions: true,
            results: true,
            resultArchive: true,
          },
        },
      },
    );

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.quest.create).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        data: {
          title: 'Quest 1',
          description: 'Desc 1',
          isDraft: true,
          authorId: 'admin-1',
          questions: {
            create: [
              {
                text: 'Q1',
                order: 1,
                answers: {
                  create: [
                    { text: 'A1', isCorrect: true },
                    { text: 'A2', isCorrect: false },
                  ],
                },
              },
            ],
          },
        },
      }),
    );
    expect(tx.quest.create).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Quest 2',
          description: '',
          isDraft: true,
          authorId: 'admin-1',
        }),
      }),
    );
    expect(result).toEqual({
      importedCount: 2,
      quests: [
        expect.objectContaining({ id: 'quest-1', title: 'Quest 1' }),
        expect.objectContaining({ id: 'quest-2', title: 'Quest 2' }),
      ],
    });
  });

  it('import should reject invalid payload even if called without preview', async () => {
    prisma.quest.findMany.mockResolvedValue([]);

    await expect(
      service.import(
        {
          content: JSON.stringify({
            version: 1,
            quests: [
              {
                title: 'Quest 1',
                questions: [
                  {
                    text: 'Q1',
                    answers: [{ text: 'A1', isCorrect: false }],
                  },
                ],
              },
            ],
          }),
        },
        ADMIN,
        { author: true },
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('import should map Prisma unique-title conflicts to ConflictException', async () => {
    prisma.quest.findMany.mockResolvedValue([]);

    const conflictError = new Error(
      'Unique constraint failed on the fields: (`title`)',
    ) as Error & { code: string };
    Object.setPrototypeOf(
      conflictError,
      Prisma.PrismaClientKnownRequestError.prototype,
    );
    conflictError.code = 'P2002';

    const tx = {
      quest: {
        create: jest.fn().mockRejectedValue(conflictError),
      },
    };

    prisma.$transaction.mockImplementation(
      async (callback: (txArg: typeof tx) => Promise<unknown>) => callback(tx),
    );

    await expect(
      service.import(
        {
          content: JSON.stringify({
            version: 1,
            quests: [
              {
                title: 'Quest 1',
                questions: [
                  {
                    text: 'Q1',
                    answers: [
                      { text: 'A1', isCorrect: true },
                      { text: 'A2', isCorrect: false },
                    ],
                  },
                ],
              },
            ],
          }),
        },
        ADMIN,
        { author: true },
      ),
    ).rejects.toThrow('Quest title already exists');
  });
});
