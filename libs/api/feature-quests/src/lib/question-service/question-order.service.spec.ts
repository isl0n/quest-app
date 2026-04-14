import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PRISMA } from '@quest-app/api-data-access-prisma';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import { QuestionOrderService } from './question-order.service';

describe('QuestionOrderService', () => {
  let service: QuestionOrderService;

  let tx: {
    quest: {
      findUnique: jest.Mock;
    };
    question: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    $executeRaw: jest.Mock;
  };

  let prisma: {
    $transaction: jest.Mock;
  };

  beforeEach(async () => {
    tx = {
      quest: {
        findUnique: jest.fn(),
      },
      question: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      $executeRaw: jest.fn(),
    };

    prisma = {
      $transaction: jest.fn(
        async (callback: (transaction: typeof tx) => unknown) => callback(tx)
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionOrderService,
        { provide: PRISMA, useValue: prisma },
      ],
    }).compile();

    service = module.get(QuestionOrderService);
  });

  it('should insert a question into the middle and shift following questions', async () => {
    const created = {
      id: 'question-2-new',
      questId: 'quest-1',
      text: 'Inserted',
      order: 2,
    };

    tx.quest.findUnique.mockResolvedValue({ id: 'quest-1' });
    tx.question.findFirst.mockResolvedValue({ order: 3 });
    tx.question.create.mockResolvedValue(created);

    const result = await service.createQuestion({
      questId: 'quest-1',
      text: 'Inserted',
      order: 2,
    });

    expect(prisma.$transaction).toHaveBeenCalledWith(
      expect.any(Function),
      expect.objectContaining({
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      })
    );
    expect(tx.$executeRaw).toHaveBeenCalledTimes(2);
    expect(tx.$executeRaw.mock.calls[0][0].values).toEqual([4, 'quest-1', 2, 3]);
    expect(tx.$executeRaw.mock.calls[1][0].values).toEqual([
      -3,
      'quest-1',
      6,
      7,
    ]);
    expect(tx.question.create).toHaveBeenCalledWith({
      data: {
        text: 'Inserted',
        order: 2,
        quest: { connect: { id: 'quest-1' } },
      },
    });
    expect(result).toEqual(created);
  });

  it('should normalize create order below one to the start of the sequence', async () => {
    const created = {
      id: 'question-1-new',
      questId: 'quest-1',
      text: 'At start',
      order: 1,
    };

    tx.quest.findUnique.mockResolvedValue({ id: 'quest-1' });
    tx.question.findFirst.mockResolvedValue({ order: 2 });
    tx.question.create.mockResolvedValue(created);

    const result = await service.createQuestion({
      questId: 'quest-1',
      text: 'At start',
      order: 0,
    });

    expect(tx.$executeRaw.mock.calls[0][0].values).toEqual([3, 'quest-1', 1, 2]);
    expect(tx.$executeRaw.mock.calls[1][0].values).toEqual([
      -2,
      'quest-1',
      4,
      5,
    ]);
    expect(tx.question.create).toHaveBeenCalledWith({
      data: {
        text: 'At start',
        order: 1,
        quest: { connect: { id: 'quest-1' } },
      },
    });
    expect(result).toEqual(created);
  });

  it('should append a question to the end when requested order is above max', async () => {
    const created = {
      id: 'question-4-new',
      questId: 'quest-1',
      text: 'At end',
      order: 4,
    };

    tx.quest.findUnique.mockResolvedValue({ id: 'quest-1' });
    tx.question.findFirst.mockResolvedValue({ order: 3 });
    tx.question.create.mockResolvedValue(created);

    const result = await service.createQuestion({
      questId: 'quest-1',
      text: 'At end',
      order: 99,
    });

    expect(tx.$executeRaw).not.toHaveBeenCalled();
    expect(tx.question.create).toHaveBeenCalledWith({
      data: {
        text: 'At end',
        order: 4,
        quest: { connect: { id: 'quest-1' } },
      },
    });
    expect(result).toEqual(created);
  });

  it('should move a question downward and shift the affected range up', async () => {
    const updated = {
      id: 'question-2',
      questId: 'quest-1',
      text: 'Moved down',
      order: 4,
    };

    tx.question.findUnique.mockResolvedValue({
      id: 'question-2',
      questId: 'quest-1',
      text: 'Before',
      order: 2,
    });
    tx.question.findFirst.mockResolvedValue({ order: 5 });
    tx.question.update
      .mockResolvedValueOnce({ id: 'question-2', order: 8 })
      .mockResolvedValueOnce(updated);

    const result = await service.updateQuestion('question-2', {
      text: 'Moved down',
      order: 4,
    });

    expect(tx.question.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'question-2' },
      data: { order: 8 },
    });
    expect(tx.$executeRaw.mock.calls[0][0].values).toEqual([6, 'quest-1', 3, 4]);
    expect(tx.$executeRaw.mock.calls[1][0].values).toEqual([
      -7,
      'quest-1',
      9,
      10,
    ]);
    expect(tx.question.update).toHaveBeenNthCalledWith(2, {
      where: { id: 'question-2' },
      data: {
        text: 'Moved down',
        order: 4,
      },
    });
    expect(result).toEqual(updated);
  });

  it('should move a question upward and shift the affected range down', async () => {
    const updated = {
      id: 'question-4',
      questId: 'quest-1',
      text: 'Moved up',
      order: 2,
    };

    tx.question.findUnique.mockResolvedValue({
      id: 'question-4',
      questId: 'quest-1',
      text: 'Before',
      order: 4,
    });
    tx.question.findFirst.mockResolvedValue({ order: 5 });
    tx.question.update
      .mockResolvedValueOnce({ id: 'question-4', order: 10 })
      .mockResolvedValueOnce(updated);

    const result = await service.updateQuestion('question-4', {
      text: 'Moved up',
      order: 2,
    });

    expect(tx.question.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'question-4' },
      data: { order: 10 },
    });
    expect(tx.$executeRaw.mock.calls[0][0].values).toEqual([6, 'quest-1', 2, 3]);
    expect(tx.$executeRaw.mock.calls[1][0].values).toEqual([
      -5,
      'quest-1',
      8,
      9,
    ]);
    expect(tx.question.update).toHaveBeenNthCalledWith(2, {
      where: { id: 'question-4' },
      data: {
        text: 'Moved up',
        order: 2,
      },
    });
    expect(result).toEqual(updated);
  });

  it('should normalize update order below one to the start of the sequence', async () => {
    const updated = {
      id: 'question-4',
      questId: 'quest-1',
      text: 'Moved to start',
      order: 1,
    };

    tx.question.findUnique.mockResolvedValue({
      id: 'question-4',
      questId: 'quest-1',
      text: 'Before',
      order: 4,
    });
    tx.question.findFirst.mockResolvedValue({ order: 5 });
    tx.question.update
      .mockResolvedValueOnce({ id: 'question-4', order: 10 })
      .mockResolvedValueOnce(updated);

    const result = await service.updateQuestion('question-4', {
      text: 'Moved to start',
      order: 0,
    });

    expect(tx.question.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'question-4' },
      data: { order: 10 },
    });
    expect(tx.$executeRaw.mock.calls[0][0].values).toEqual([6, 'quest-1', 1, 3]);
    expect(tx.$executeRaw.mock.calls[1][0].values).toEqual([
      -5,
      'quest-1',
      7,
      9,
    ]);
    expect(tx.question.update).toHaveBeenNthCalledWith(2, {
      where: { id: 'question-4' },
      data: {
        text: 'Moved to start',
        order: 1,
      },
    });
    expect(result).toEqual(updated);
  });

  it('should move a question to the end when requested order is above max', async () => {
    const updated = {
      id: 'question-2',
      questId: 'quest-1',
      text: 'Moved to end',
      order: 5,
    };

    tx.question.findUnique.mockResolvedValue({
      id: 'question-2',
      questId: 'quest-1',
      text: 'Before',
      order: 2,
    });
    tx.question.findFirst.mockResolvedValue({ order: 5 });
    tx.question.update
      .mockResolvedValueOnce({ id: 'question-2', order: 8 })
      .mockResolvedValueOnce(updated);

    const result = await service.updateQuestion('question-2', {
      text: 'Moved to end',
      order: 99,
    });

    expect(tx.question.update).toHaveBeenNthCalledWith(1, {
      where: { id: 'question-2' },
      data: { order: 8 },
    });
    expect(tx.$executeRaw.mock.calls[0][0].values).toEqual([6, 'quest-1', 3, 5]);
    expect(tx.$executeRaw.mock.calls[1][0].values).toEqual([
      -7,
      'quest-1',
      9,
      11,
    ]);
    expect(tx.question.update).toHaveBeenNthCalledWith(2, {
      where: { id: 'question-2' },
      data: {
        text: 'Moved to end',
        order: 5,
      },
    });
    expect(result).toEqual(updated);
  });

  it('should update question text without shifting neighbours when order stays the same', async () => {
    const updated = {
      id: 'question-2',
      questId: 'quest-1',
      text: 'Updated text',
      order: 2,
    };

    tx.question.findUnique.mockResolvedValue({
      id: 'question-2',
      questId: 'quest-1',
      text: 'Before',
      order: 2,
    });
    tx.question.findFirst.mockResolvedValue({ order: 5 });
    tx.question.update.mockResolvedValue(updated);

    const result = await service.updateQuestion('question-2', {
      text: 'Updated text',
      order: 2,
    });

    expect(tx.$executeRaw).not.toHaveBeenCalled();
    expect(tx.question.update).toHaveBeenCalledTimes(1);
    expect(tx.question.update).toHaveBeenCalledWith({
      where: { id: 'question-2' },
      data: {
        text: 'Updated text',
        order: 2,
      },
    });
    expect(result).toEqual(updated);
  });

  it('should compact remaining question orders after delete', async () => {
    const deleted = {
      id: 'question-2',
      questId: 'quest-1',
      text: 'Removed',
      order: 2,
    };

    tx.question.findUnique.mockResolvedValue({
      id: 'question-2',
      questId: 'quest-1',
      text: 'Removed',
      order: 2,
    });
    tx.question.findFirst.mockResolvedValue({ order: 4 });
    tx.question.delete.mockResolvedValue(deleted);

    const result = await service.deleteQuestion('question-2');

    expect(tx.question.delete).toHaveBeenCalledWith({
      where: { id: 'question-2' },
    });
    expect(tx.$executeRaw.mock.calls[0][0].values).toEqual([5, 'quest-1', 3, 4]);
    expect(tx.$executeRaw.mock.calls[1][0].values).toEqual([
      -6,
      'quest-1',
      8,
      9,
    ]);
    expect(result).toEqual(deleted);
  });

  it('should throw when the target quest does not exist during create', async () => {
    tx.quest.findUnique.mockResolvedValue(null);

    await expect(
      service.createQuestion({
        questId: 'missing-quest',
        text: 'Inserted',
        order: 1,
      })
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
