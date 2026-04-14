import { QuestionCountLoader } from './question-count.loader';

describe('QuestionCountLoader', () => {
  let loader: QuestionCountLoader;

  let prisma: {
    answer: {
      groupBy: jest.Mock;
    };
  };

  beforeEach(() => {
    prisma = {
      answer: {
        groupBy: jest.fn(),
      },
    };

    loader = new QuestionCountLoader(prisma as never);
  });

  it('should batch pending question ids into one groupBy query', async () => {
    prisma.answer.groupBy.mockResolvedValue([
      { questionId: 'question-1', _count: { _all: 2 } },
      { questionId: 'question-2', _count: { _all: 1 } },
    ]);

    const [count1, count2] = await Promise.all([
      loader.loadAnswersCount('question-1'),
      loader.loadAnswersCount('question-2'),
    ]);

    expect(prisma.answer.groupBy).toHaveBeenCalledTimes(1);
    expect(prisma.answer.groupBy).toHaveBeenCalledWith({
      by: ['questionId'],
      where: {
        questionId: {
          in: ['question-1', 'question-2'],
        },
      },
      _count: {
        _all: true,
      },
    });
    expect(count1).toBe(2);
    expect(count2).toBe(1);
  });

  it('should reuse the same cached promise for duplicate question ids', async () => {
    prisma.answer.groupBy.mockResolvedValue([
      { questionId: 'question-1', _count: { _all: 4 } },
    ]);

    const promiseA = loader.loadAnswersCount('question-1');
    const promiseB = loader.loadAnswersCount('question-1');

    expect(promiseA).toBe(promiseB);

    await expect(Promise.all([promiseA, promiseB])).resolves.toEqual([4, 4]);
    expect(prisma.answer.groupBy).toHaveBeenCalledTimes(1);
  });

  it('should fallback to zero when the grouped row is missing', async () => {
    prisma.answer.groupBy.mockResolvedValue([]);

    await expect(loader.loadAnswersCount('question-404')).resolves.toBe(0);
  });

  it('should clear failed entries from cache so the next call can retry', async () => {
    prisma.answer.groupBy
      .mockRejectedValueOnce(new Error('db failed'))
      .mockResolvedValueOnce([{ questionId: 'question-1', _count: { _all: 5 } }]);

    await expect(loader.loadAnswersCount('question-1')).rejects.toThrow('db failed');
    await expect(loader.loadAnswersCount('question-1')).resolves.toBe(5);

    expect(prisma.answer.groupBy).toHaveBeenCalledTimes(2);
  });
});
