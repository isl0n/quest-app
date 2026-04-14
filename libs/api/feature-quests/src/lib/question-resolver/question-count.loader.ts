import { Inject, Injectable, Scope } from '@nestjs/common';
import { PRISMA, PrismaService } from '@quest-app/api-data-access-prisma';

type PendingResolver = {
  resolve: (value: number) => void;
  reject: (reason?: unknown) => void;
};

@Injectable({ scope: Scope.REQUEST })
export class QuestionCountLoader {
  private readonly cache = new Map<string, Promise<number>>();
  private readonly pendingIds = new Set<string>();
  private readonly pendingResolvers = new Map<string, PendingResolver[]>();
  private flushPromise: Promise<void> | null = null;

  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  loadAnswersCount(questionId: string): Promise<number> {
    const cached = this.cache.get(questionId);
    if (cached) {
      return cached;
    }

    const promise = new Promise<number>((resolve, reject) => {
      const queue = this.pendingResolvers.get(questionId) ?? [];
      queue.push({ resolve, reject });
      this.pendingResolvers.set(questionId, queue);
      this.pendingIds.add(questionId);
      this.scheduleFlush();
    });

    this.cache.set(questionId, promise);

    return promise;
  }

  private scheduleFlush(): void {
    if (this.flushPromise) {
      return;
    }

    this.flushPromise = Promise.resolve().then(async () => {
      const questionIds = Array.from(this.pendingIds);
      const pendingEntries = new Map(this.pendingResolvers);

      this.pendingIds.clear();
      this.pendingResolvers.clear();
      this.flushPromise = null;

      if (!questionIds.length) {
        return;
      }

      try {
        const rows = await this.prisma.answer.groupBy({
          by: ['questionId'],
          where: {
            questionId: {
              in: questionIds,
            },
          },
          _count: {
            _all: true,
          },
        });

        const countsByQuestionId = new Map(
          rows.map((row) => [row.questionId, row._count._all]),
        );

        for (const questionId of questionIds) {
          const count = countsByQuestionId.get(questionId) ?? 0;
          for (const pending of pendingEntries.get(questionId) ?? []) {
            pending.resolve(count);
          }
        }
      } catch (error) {
        for (const questionId of questionIds) {
          this.cache.delete(questionId);
          for (const pending of pendingEntries.get(questionId) ?? []) {
            pending.reject(error);
          }
        }
      }
    });
  }
}
