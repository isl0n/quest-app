import { GUARDS_METADATA } from '@nestjs/common/constants';
import { Test, TestingModule } from '@nestjs/testing';
import { PRISMA } from '@quest-app/api-data-access-prisma';
import { SortOrder } from '@quest-app/api-data-access-prisma/gql';
import { GqlAuthGuard, RolesGuard, ROLES_KEY } from '@quest-app/api-util-authz';
import { QuestionOrderField } from '../dto/question-crud.dto';
import { QuestionOrderService } from '../question-service/question-order.service';
import { QuestionCountLoader } from './question-count.loader';
import { QuestionResolver } from './question.resolver';

describe('QuestionResolver', () => {
  let resolver: QuestionResolver;

  let questionCountLoader: {
    loadAnswersCount: jest.Mock;
  };

  let questionOrderService: {
    createQuestion: jest.Mock;
    updateQuestion: jest.Mock;
    deleteQuestion: jest.Mock;
  };

  let prisma: {
    question: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
    };
  };

  beforeEach(async () => {
    questionCountLoader = {
      loadAnswersCount: jest.fn(),
    };

    questionOrderService = {
      createQuestion: jest.fn(),
      updateQuestion: jest.fn(),
      deleteQuestion: jest.fn(),
    };

    prisma = {
      question: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionResolver,
        { provide: PRISMA, useValue: prisma },
        { provide: QuestionCountLoader, useValue: questionCountLoader },
        { provide: QuestionOrderService, useValue: questionOrderService },
      ],
    }).compile();

    resolver = module.get(QuestionResolver);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });

  it('should keep ADMIN guards on all question queries and mutations', () => {
    const adminOnlyMethods = [
      QuestionResolver.prototype.questions,
      QuestionResolver.prototype.question,
      QuestionResolver.prototype.questionCreate,
      QuestionResolver.prototype.questionUpdate,
      QuestionResolver.prototype.questionDelete,
    ];

    for (const method of adminOnlyMethods) {
      expect(Reflect.getMetadata(GUARDS_METADATA, method)).toEqual([
        GqlAuthGuard,
        RolesGuard,
      ]);
      expect(Reflect.getMetadata(ROLES_KEY, method)).toEqual(['ADMIN']);
    }
  });

  it('questions should call findMany with stable default order', async () => {
    prisma.question.findMany.mockResolvedValue([]);

    const result = await resolver.questions(null);

    expect(prisma.question.findMany).toHaveBeenCalledWith({
      orderBy: [{ questId: 'asc' }, { order: 'asc' }],
    });
    expect(result).toEqual([]);
  });

  it('questions should apply args, clamp take and allow custom orderBy', async () => {
    const rows = [{ id: 'question-1' }];
    prisma.question.findMany.mockResolvedValue(rows);

    const result = await resolver.questions({
      skip: 10,
      take: 500,
      filter: { questId: 'quest-1', textContains: 'Q' },
      orderBy: [{ field: QuestionOrderField.Text, direction: SortOrder.desc }],
    });

    expect(prisma.question.findMany).toHaveBeenCalledWith({
      skip: 10,
      take: 100,
      where: {
        AND: [
          { questId: 'quest-1' },
          { text: { contains: 'Q', mode: 'insensitive' } },
        ],
      },
      orderBy: [{ text: 'desc' }],
    });
    expect(result).toEqual(rows);
  });

  it('question should call findUnique by id', async () => {
    const question = { id: 'question-1' };
    prisma.question.findUnique.mockResolvedValue(question);

    const result = await resolver.question('question-1');

    expect(prisma.question.findUnique).toHaveBeenCalledWith({
      where: { id: 'question-1' },
    });
    expect(result).toEqual(question);
  });

  it('question should return null when not found', async () => {
    prisma.question.findUnique.mockResolvedValue(null);

    await expect(resolver.question('missing')).resolves.toBeNull();
  });

  it('resolveCount should use the batched loader', async () => {
    questionCountLoader.loadAnswersCount.mockResolvedValue(3);

    await expect(resolver.resolveCount({ id: 'question-1' })).resolves.toEqual({
      answers: 3,
    });

    expect(questionCountLoader.loadAnswersCount).toHaveBeenCalledWith('question-1');
  });

  it('questionCreate should delegate to question order service', async () => {
    const created = { id: 'question-1' };
    questionOrderService.createQuestion.mockResolvedValue(created);

    const result = await resolver.questionCreate({
      questId: 'quest-1',
      text: 'Question?',
      order: 1,
    });

    expect(questionOrderService.createQuestion).toHaveBeenCalledWith({
      questId: 'quest-1',
      text: 'Question?',
      order: 1,
    });
    expect(result).toEqual(created);
  });

  it('questionUpdate should delegate to question order service', async () => {
    const updated = { id: 'question-1' };
    questionOrderService.updateQuestion.mockResolvedValue(updated);

    const result = await resolver.questionUpdate('question-1', {
      text: 'Updated?',
      order: 2,
    });

    expect(questionOrderService.updateQuestion).toHaveBeenCalledWith(
      'question-1',
      {
        text: 'Updated?',
        order: 2,
      }
    );
    expect(result).toEqual(updated);
  });

  it('questionDelete should delegate to question order service', async () => {
    const removed = { id: 'question-1' };
    questionOrderService.deleteQuestion.mockResolvedValue(removed);

    const result = await resolver.questionDelete('question-1');

    expect(questionOrderService.deleteQuestion).toHaveBeenCalledWith(
      'question-1'
    );
    expect(result).toEqual(removed);
  });
});
