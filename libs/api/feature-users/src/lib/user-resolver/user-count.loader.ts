import { Inject, Injectable, Scope } from '@nestjs/common';
import { PRISMA, PrismaService } from '@quest-app/api-data-access-prisma';
import { UserCount } from '@quest-app/api-data-access-prisma/gql';

type PendingResolver = {
  resolve: (value: UserCountPayload) => void;
  reject: (reason?: unknown) => void;
};

type UserCountPayload = Pick<
  UserCount,
  'results' | 'archivedResults' | 'authoredQuests'
>;

const EMPTY_COUNTS: UserCountPayload = {
  results: 0,
  archivedResults: 0,
  authoredQuests: 0,
};

@Injectable({ scope: Scope.REQUEST })
export class UserCountLoader {
  private readonly cache = new Map<string, Promise<UserCountPayload>>();
  private readonly pendingIds = new Set<string>();
  private readonly pendingResolvers = new Map<string, PendingResolver[]>();
  private flushPromise: Promise<void> | null = null;

  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  load(userId: string): Promise<UserCountPayload> {
    const cached = this.cache.get(userId);
    if (cached) {
      return cached;
    }

    const promise = new Promise<UserCountPayload>((resolve, reject) => {
      const queue = this.pendingResolvers.get(userId) ?? [];
      queue.push({ resolve, reject });
      this.pendingResolvers.set(userId, queue);
      this.pendingIds.add(userId);
      this.scheduleFlush();
    });

    this.cache.set(userId, promise);

    return promise;
  }

  private scheduleFlush(): void {
    if (this.flushPromise) {
      return;
    }

    this.flushPromise = Promise.resolve().then(async () => {
      const userIds = Array.from(this.pendingIds);
      const pendingEntries = new Map(this.pendingResolvers);

      this.pendingIds.clear();
      this.pendingResolvers.clear();
      this.flushPromise = null;

      if (!userIds.length) {
        return;
      }

      try {
        const rows = await this.prisma.user.findMany({
          where: {
            id: {
              in: userIds,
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

        const countsByUserId = new Map<string, UserCountPayload>(
          rows.map((row) => [row.id, row._count]),
        );

        for (const userId of userIds) {
          const count = countsByUserId.get(userId) ?? EMPTY_COUNTS;
          for (const pending of pendingEntries.get(userId) ?? []) {
            pending.resolve(count);
          }
        }
      } catch (error) {
        for (const userId of userIds) {
          this.cache.delete(userId);
          for (const pending of pendingEntries.get(userId) ?? []) {
            pending.reject(error);
          }
        }
      }
    });
  }
}
