import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import { PRISMA } from '@quest-app/api-data-access-prisma';
import { GqlAuthGuard, RolesGuard, ROLES_KEY } from '@quest-app/api-util-authz';
import { SortOrder } from '@quest-app/api-data-access-prisma/gql';
import { AnswerOrderField } from '../dto/answer-crud.dto';
import { AnswerResolver } from './answer.resolver';

describe('AnswerResolver', () => {
  let resolver: AnswerResolver;

  let prisma: {
    answer: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      answer: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnswerResolver,
        { provide: PRISMA, useValue: prisma },
      ],
    }).compile();

    resolver = module.get(AnswerResolver);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });

  it('should keep ADMIN guards on all answer queries and mutations', () => {
    const adminOnlyMethods = [
      AnswerResolver.prototype.answers,
      AnswerResolver.prototype.answer,
      AnswerResolver.prototype.answerCreate,
      AnswerResolver.prototype.answerUpdate,
      AnswerResolver.prototype.answerDelete,
    ];

    for (const method of adminOnlyMethods) {
      expect(Reflect.getMetadata(GUARDS_METADATA, method)).toEqual([
        GqlAuthGuard,
        RolesGuard,
      ]);
      expect(Reflect.getMetadata(ROLES_KEY, method)).toEqual(['ADMIN']);
    }
  });

  it('answers should call findMany with stable default order', async () => {
    prisma.answer.findMany.mockResolvedValue([]);

    const result = await resolver.answers(null);

    expect(prisma.answer.findMany).toHaveBeenCalledWith({
      orderBy: [{ questionId: 'asc' }, { text: 'asc' }],
    });
    expect(result).toEqual([]);
  });

  it('answers should apply args, clamp take and allow custom orderBy', async () => {
    const rows = [{ id: 'answer-1' }];
    prisma.answer.findMany.mockResolvedValue(rows);

    const result = await resolver.answers({
      skip: 10,
      take: 500,
      filter: { questionId: 'question-1', isCorrect: true, textContains: 'A' },
      orderBy: [{ field: AnswerOrderField.Text, direction: SortOrder.desc }],
    });

    expect(prisma.answer.findMany).toHaveBeenCalledWith({
      skip: 10,
      take: 100,
      where: {
        AND: [
          { questionId: 'question-1' },
          { isCorrect: true },
          { text: { contains: 'A', mode: 'insensitive' } },
        ],
      },
      orderBy: [{ text: 'desc' }],
    });
    expect(result).toEqual(rows);
  });

  it('answers should support bulk questionIdIn filter for quest editor read model', async () => {
    const rows = [{ id: 'answer-1' }, { id: 'answer-2' }];
    prisma.answer.findMany.mockResolvedValue(rows);

    const result = await resolver.answers({
      filter: {
        questionIdIn: ['question-1', 'question-2'],
      },
    });

    expect(prisma.answer.findMany).toHaveBeenCalledWith({
      where: {
        questionId: {
          in: ['question-1', 'question-2'],
        },
      },
      orderBy: [{ questionId: 'asc' }, { text: 'asc' }],
    });
    expect(result).toEqual(rows);
  });

  it('answer should call findUnique by id', async () => {
    const answer = { id: 'answer-1' };
    prisma.answer.findUnique.mockResolvedValue(answer);

    const result = await resolver.answer('answer-1');

    expect(prisma.answer.findUnique).toHaveBeenCalledWith({
      where: { id: 'answer-1' },
    });
    expect(result).toEqual(answer);
  });

  it('answer should return null when not found', async () => {
    prisma.answer.findUnique.mockResolvedValue(null);

    await expect(resolver.answer('missing')).resolves.toBeNull();
  });

  it('answerCreate should call create with data', async () => {
    const created = { id: 'answer-1' };
    prisma.answer.create.mockResolvedValue(created);

    const result = await resolver.answerCreate({
      questionId: 'question-1',
      text: 'Answer',
      isCorrect: true,
    });

    expect(prisma.answer.create).toHaveBeenCalledWith({
      data: {
        text: 'Answer',
        isCorrect: true,
        question: { connect: { id: 'question-1' } },
      },
    });
    expect(result).toEqual(created);
  });

  it('answerCreate should default isCorrect to false when omitted', async () => {
    const created = { id: 'answer-2' };
    prisma.answer.create.mockResolvedValue(created);

    const result = await resolver.answerCreate({
      questionId: 'question-1',
      text: 'Answer',
    });

    expect(prisma.answer.create).toHaveBeenCalledWith({
      data: {
        text: 'Answer',
        isCorrect: false,
        question: { connect: { id: 'question-1' } },
      },
    });
    expect(result).toEqual(created);
  });

  it('answerUpdate should call update with id and data', async () => {
    const updated = { id: 'answer-1' };
    prisma.answer.update.mockResolvedValue(updated);

    const result = await resolver.answerUpdate('answer-1', {
      text: 'Updated',
      isCorrect: false,
    });

    expect(prisma.answer.update).toHaveBeenCalledWith({
      where: { id: 'answer-1' },
      data: { text: 'Updated', isCorrect: false },
    });
    expect(result).toEqual(updated);
  });

  it('answerUpdate should ignore undefined text and isCorrect fields', async () => {
    const updated = { id: 'answer-1' };
    prisma.answer.update.mockResolvedValue(updated);

    const result = await resolver.answerUpdate('answer-1', {
      text: undefined,
      isCorrect: undefined,
    });

    expect(prisma.answer.update).toHaveBeenCalledWith({
      where: { id: 'answer-1' },
      data: {},
    });
    expect(result).toEqual(updated);
  });

  it('answerDelete should call delete by id', async () => {
    const removed = { id: 'answer-1' };
    prisma.answer.delete.mockResolvedValue(removed);

    const result = await resolver.answerDelete('answer-1');

    expect(prisma.answer.delete).toHaveBeenCalledWith({ where: { id: 'answer-1' } });
    expect(result).toEqual(removed);
  });
});
