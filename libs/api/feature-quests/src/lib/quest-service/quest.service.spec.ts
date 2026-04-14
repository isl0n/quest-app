import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PRISMA } from '@quest-app/api-data-access-prisma';
import { QuestService } from './quest.service';

const USER = { id: 'user-1', email: 'user@quest.app', role: 'USER' };
const ADMIN = { id: 'admin-1', email: 'admin@quest.app', role: 'ADMIN' };

describe('QuestService', () => {
  let service: QuestService;
  let prisma: {
    quest: {
      findUnique: jest.Mock;
    };
    question: {
      findMany: jest.Mock;
    };
    questResult: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };

  beforeEach(async () => {
    prisma = {
      quest: {
        findUnique: jest.fn(),
      },
      question: {
        findMany: jest.fn(),
      },
      questResult: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestService,
        {
          provide: PRISMA,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<QuestService>(QuestService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('questForPass should map multiCorrect and hide isCorrect', async () => {
    prisma.quest.findUnique.mockResolvedValue({
      id: 'quest-1',
      title: 'Quest',
      description: 'Desc',
      isDraft: false,
      questions: [
        {
          id: 'q-1',
          questId: 'quest-1',
          text: 'Q1',
          order: 1,
          answers: [
            {
              id: 'a-1',
              questionId: 'q-1',
              text: 'A1',
              isCorrect: true,
            },
            {
              id: 'a-2',
              questionId: 'q-1',
              text: 'A2',
              isCorrect: false,
            },
          ],
        },
        {
          id: 'q-2',
          questId: 'quest-1',
          text: 'Q2',
          order: 2,
          answers: [
            {
              id: 'b-1',
              questionId: 'q-2',
              text: 'B1',
              isCorrect: true,
            },
            {
              id: 'b-2',
              questionId: 'q-2',
              text: 'B2',
              isCorrect: true,
            },
          ],
        },
      ],
    });

    const result = await service.questForPass('quest-1', USER);

    expect(prisma.quest.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'quest-1' },
      }),
    );
    expect(result).toEqual({
      id: 'quest-1',
      title: 'Quest',
      description: 'Desc',
      questions: [
        {
          id: 'q-1',
          questId: 'quest-1',
          text: 'Q1',
          order: 1,
          multiCorrect: false,
          answers: [
            { id: 'a-1', questionId: 'q-1', text: 'A1' },
            { id: 'a-2', questionId: 'q-1', text: 'A2' },
          ],
        },
        {
          id: 'q-2',
          questId: 'quest-1',
          text: 'Q2',
          order: 2,
          multiCorrect: true,
          answers: [
            { id: 'b-1', questionId: 'q-2', text: 'B1' },
            { id: 'b-2', questionId: 'q-2', text: 'B2' },
          ],
        },
      ],
    });
  });

  it('questForPass should throw when quest does not exist', async () => {
    prisma.quest.findUnique.mockResolvedValue(null);

    await expect(service.questForPass('missing', USER)).rejects.toThrow(
      'Quest not found',
    );
  });

  it('questForPass should hide draft quests from USER (NOT_FOUND)', async () => {
    prisma.quest.findUnique.mockResolvedValue({
      id: 'quest-1',
      title: 'Quest',
      description: 'Desc',
      isDraft: true,
      questions: [],
    });

    await expect(service.questForPass('quest-1', USER)).rejects.toThrow(
      'Quest not found',
    );
  });

  it('questPassStatus should return AVAILABLE for published quest without result', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: false });
    prisma.questResult.findUnique.mockResolvedValue(null);

    const result = await service.questPassStatus('quest-1', USER);

    expect(prisma.quest.findUnique).toHaveBeenCalledWith({
      where: { id: 'quest-1' },
      select: { id: true, isDraft: true },
    });
    expect(prisma.questResult.findUnique).toHaveBeenCalledWith({
      where: {
        userId_questId: {
          userId: 'user-1',
          questId: 'quest-1',
        },
      },
      select: { id: true },
    });
    expect(result).toEqual({
      questId: 'quest-1',
      canStart: true,
      status: 'AVAILABLE',
      persistedOnComplete: true,
      existingResultId: null,
    });
  });

  it('questPassStatus should return ALREADY_COMPLETED for published quest with result', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: false });
    prisma.questResult.findUnique.mockResolvedValue({ id: 'result-1' });

    const result = await service.questPassStatus('quest-1', USER);

    expect(result).toEqual({
      questId: 'quest-1',
      canStart: false,
      status: 'ALREADY_COMPLETED',
      persistedOnComplete: true,
      existingResultId: 'result-1',
    });
  });

  it('questPassStatus should return DRAFT_ADMIN_PREVIEW for ADMIN on draft quest', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: true });

    const result = await service.questPassStatus('quest-1', ADMIN);

    expect(prisma.questResult.findUnique).not.toHaveBeenCalled();
    expect(result).toEqual({
      questId: 'quest-1',
      canStart: true,
      status: 'DRAFT_ADMIN_PREVIEW',
      persistedOnComplete: false,
      existingResultId: null,
    });
  });

  it('questForPass should set multiCorrect false when no correct answers', async () => {
    prisma.quest.findUnique.mockResolvedValue({
      id: 'quest-2',
      title: 'Quest 2',
      description: 'Desc 2',
      isDraft: false,
      questions: [
        {
          id: 'q-3',
          questId: 'quest-2',
          text: 'Q3',
          order: 1,
          answers: [
            {
              id: 'c-1',
              questionId: 'q-3',
              text: 'C1',
              isCorrect: false,
            },
            {
              id: 'c-2',
              questionId: 'q-3',
              text: 'C2',
              isCorrect: false,
            },
          ],
        },
      ],
    });

    const result = await service.questForPass('quest-2', USER);

    expect(result.questions).toEqual([
      {
        id: 'q-3',
        questId: 'quest-2',
        text: 'Q3',
        order: 1,
        multiCorrect: false,
        answers: [
          { id: 'c-1', questionId: 'q-3', text: 'C1' },
          { id: 'c-2', questionId: 'q-3', text: 'C2' },
        ],
      },
    ]);
  });

  it('passQuest should throw when quest already completed', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: false });
    prisma.questResult.findUnique.mockResolvedValue({ id: 'result-1' });

    await expect(
      service.passQuest({ questId: 'quest-1', answers: [] }, USER),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.question.findMany).not.toHaveBeenCalled();
    expect(prisma.questResult.create).not.toHaveBeenCalled();
  });

  it('passQuest should calculate score and create result', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: false });
    prisma.questResult.findUnique.mockResolvedValue(null);
    prisma.question.findMany.mockResolvedValue([
      {
        id: 'q-1',
        answers: [
          { id: 'a-1', isCorrect: true },
          { id: 'a-2', isCorrect: false },
        ],
      },
      {
        id: 'q-2',
        answers: [
          { id: 'b-1', isCorrect: true },
          { id: 'b-2', isCorrect: true },
        ],
      },
      {
        id: 'q-3',
        answers: [{ id: 'c-1', isCorrect: false }],
      },
    ]);
    prisma.questResult.create.mockResolvedValue({ id: 'result-1', score: 2 });

    const result = await service.passQuest(
      {
        questId: 'quest-1',
        answers: [
          { questionId: 'q-1', answerId: 'a-1' },
          { questionId: 'q-1', answerId: 'a-1' },
          { questionId: 'q-2', answerId: 'b-1' },
          { questionId: 'unknown', answerId: 'x-1' },
        ],
      },
      USER,
    );

    expect(prisma.quest.findUnique).toHaveBeenCalledWith({
      where: { id: 'quest-1' },
      select: { id: true, isDraft: true },
    });

    expect(prisma.questResult.findUnique).toHaveBeenCalledWith({
      where: {
        userId_questId: {
          userId: 'user-1',
          questId: 'quest-1',
        },
      },
      select: { id: true },
    });
    expect(prisma.question.findMany).toHaveBeenCalledWith({
      where: { questId: 'quest-1' },
      select: {
        id: true,
        answers: { select: { id: true, isCorrect: true } },
      },
    });
    expect(prisma.questResult.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        questId: 'quest-1',
        score: 2,
        completedAt: expect.any(Date),
      },
      select: { id: true, score: true },
    });
    expect(result).toEqual({
      questResultId: 'result-1',
      persisted: true,
      score: 2,
      total: 3,
    });
  });

  it('passQuest should not score when selected answers have same size but different ids', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: false });
    prisma.questResult.findUnique.mockResolvedValue(null);
    prisma.question.findMany.mockResolvedValue([
      {
        id: 'q-1',
        answers: [
          { id: 'a-1', isCorrect: true },
          { id: 'a-2', isCorrect: false },
        ],
      },
    ]);
    prisma.questResult.create.mockResolvedValue({ id: 'result-2', score: 0 });

    const result = await service.passQuest(
      {
        questId: 'quest-1',
        answers: [{ questionId: 'q-1', answerId: 'a-2' }],
      },
      USER,
    );

    expect(prisma.questResult.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        questId: 'quest-1',
        score: 0,
        completedAt: expect.any(Date),
      },
      select: { id: true, score: true },
    });
    expect(result).toEqual({
      questResultId: 'result-2',
      persisted: true,
      score: 0,
      total: 1,
    });
  });

  it('passQuest should not score multi-correct question when all correct answers plus extra incorrect are selected', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: false });
    prisma.questResult.findUnique.mockResolvedValue(null);
    prisma.question.findMany.mockResolvedValue([
      {
        id: 'q-1',
        answers: [
          { id: 'a-1', isCorrect: true },
          { id: 'a-2', isCorrect: true },
          { id: 'a-3', isCorrect: false },
        ],
      },
    ]);
    prisma.questResult.create.mockResolvedValue({ id: 'result-2b', score: 0 });

    const result = await service.passQuest(
      {
        questId: 'quest-1',
        answers: [
          { questionId: 'q-1', answerId: 'a-1' },
          { questionId: 'q-1', answerId: 'a-2' },
          { questionId: 'q-1', answerId: 'a-3' },
        ],
      },
      USER,
    );

    expect(prisma.questResult.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        questId: 'quest-1',
        score: 0,
        completedAt: expect.any(Date),
      },
      select: { id: true, score: true },
    });
    expect(result).toEqual({
      questResultId: 'result-2b',
      persisted: true,
      score: 0,
      total: 1,
    });
  });

  it('passQuest should not score when answer id does not belong to the selected question', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: false });
    prisma.questResult.findUnique.mockResolvedValue(null);
    prisma.question.findMany.mockResolvedValue([
      {
        id: 'q-1',
        answers: [
          { id: 'a-1', isCorrect: true },
          { id: 'a-2', isCorrect: false },
        ],
      },
    ]);
    prisma.questResult.create.mockResolvedValue({ id: 'result-2c', score: 0 });

    const result = await service.passQuest(
      {
        questId: 'quest-1',
        answers: [{ questionId: 'q-1', answerId: 'foreign-answer-id' }],
      },
      USER,
    );

    expect(prisma.questResult.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        questId: 'quest-1',
        score: 0,
        completedAt: expect.any(Date),
      },
      select: { id: true, score: true },
    });
    expect(result).toEqual({
      questResultId: 'result-2c',
      persisted: true,
      score: 0,
      total: 1,
    });
  });

  it('passQuest should handle quest without questions', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: false });
    prisma.questResult.findUnique.mockResolvedValue(null);
    prisma.question.findMany.mockResolvedValue([]);
    prisma.questResult.create.mockResolvedValue({ id: 'result-3', score: 0 });

    const result = await service.passQuest(
      { questId: 'quest-1', answers: [{ questionId: 'q-1', answerId: 'a-1' }] },
      USER,
    );

    expect(prisma.questResult.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        questId: 'quest-1',
        score: 0,
        completedAt: expect.any(Date),
      },
      select: { id: true, score: true },
    });
    expect(result).toEqual({
      questResultId: 'result-3',
      persisted: true,
      score: 0,
      total: 0,
    });
  });

  it('passQuest should score only empty-correct questions with no selected answers', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: false });
    prisma.questResult.findUnique.mockResolvedValue(null);
    prisma.question.findMany.mockResolvedValue([
      {
        id: 'q-1',
        answers: [{ id: 'a-1', isCorrect: false }],
      },
      {
        id: 'q-2',
        answers: [{ id: 'b-1', isCorrect: false }],
      },
    ]);
    prisma.questResult.create.mockResolvedValue({ id: 'result-4', score: 1 });

    const result = await service.passQuest(
      {
        questId: 'quest-1',
        answers: [{ questionId: 'q-2', answerId: 'b-1' }],
      },
      USER,
    );

    expect(prisma.questResult.create).toHaveBeenCalledWith({
      data: {
        userId: 'user-1',
        questId: 'quest-1',
        score: 1,
        completedAt: expect.any(Date),
      },
      select: { id: true, score: true },
    });
    expect(result).toEqual({
      questResultId: 'result-4',
      persisted: true,
      score: 1,
      total: 2,
    });
  });

  it('passQuest should hide draft quests from USER (NOT_FOUND)', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: true });

    await expect(
      service.passQuest({ questId: 'quest-1', answers: [] }, USER),
    ).rejects.toThrow('Quest not found');

    expect(prisma.questResult.findUnique).not.toHaveBeenCalled();
    expect(prisma.questResult.create).not.toHaveBeenCalled();
  });

  it('passQuest should not persist result for ADMIN passing draft quest', async () => {
    prisma.quest.findUnique.mockResolvedValue({ id: 'quest-1', isDraft: true });
    prisma.question.findMany.mockResolvedValue([
      {
        id: 'q-1',
        answers: [
          { id: 'a-1', isCorrect: true },
          { id: 'a-2', isCorrect: false },
        ],
      },
    ]);

    const result = await service.passQuest(
      {
        questId: 'quest-1',
        answers: [{ questionId: 'q-1', answerId: 'a-1' }],
      },
      ADMIN,
    );

    expect(prisma.questResult.findUnique).not.toHaveBeenCalled();
    expect(prisma.questResult.create).not.toHaveBeenCalled();
    expect(result).toEqual({
      questResultId: null,
      persisted: false,
      score: 1,
      total: 1,
    });
  });
});
