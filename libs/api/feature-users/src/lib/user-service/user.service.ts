import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PRISMA, PrismaService } from '@quest-app/api-data-access-prisma';
import { Role } from '@quest-app/api-data-access-prisma/gql';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import { env } from '@quest-app/shared-env';

type UserListQueryArgs = {
  skip?: number;
  take?: number;
  where?: Prisma.UserWhereInput;
  orderBy?: Prisma.UserOrderByWithRelationInput[];
};

@Injectable()
export class UserService {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  // ---- read ----
  async listUsersPage(args: UserListQueryArgs) {
    const findManyArgs = this.buildListUsersArgs(args);
    const [items, totalCount] = await Promise.all([
      this.prisma.user.findMany(findManyArgs),
      this.prisma.user.count({ where: findManyArgs.where }),
    ]);

    return { items, totalCount };
  }

  private buildListUsersArgs(args: UserListQueryArgs): Prisma.UserFindManyArgs {
    const take =
      typeof args.take === 'number'
        ? Math.min(args.take, env.OUT_LIMIT)
        : undefined;

    return {
      skip: args.skip ?? undefined,
      take,
      where: args.where ?? undefined,
      orderBy: args.orderBy?.length
        ? args.orderBy
        : [{ email: 'asc' }, { id: 'asc' }],
    };
  }

  async getUser(id: string) {
    const u = await this.prisma.user.findUnique({
      where: { id },
    });
    if (!u) throw new NotFoundException('User not found');
    return u;
  }


  // ---- create ----
  async adminCreateUser(input: {
    email: string;
    userName: string;
    password: string;
    role?: Role;
  }) {
    const passwordHash = await bcrypt.hash(input.password, 10);

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email,
          userName: input.userName,
          role: input.role ?? Role.USER,
        },
      });

      await tx.userCredentials.create({
        data: { userId: user.id, passwordHash },
      });

      return user;
    });
  }

  // ---- update (no password) ----
  async adminUpdateUser(input: {
    id: string;
    email?: string;
    userName?: string;
    role?: Role;
  }) {
    const data: Record<string, unknown> = {};
    if (typeof input.email === 'string') data['email'] = input.email;
    if (typeof input.userName === 'string') data['userName'] = input.userName;
    if (typeof input.role === 'string') data['role'] = input.role;

    if (Object.keys(data).length === 0) {
      // можно вернуть текущего пользователя, чтобы mutation была идемпотентной
      return this.getUser(input.id);
    }

    return this.prisma.user.update({
      where: { id: input.id },
      data,
    });
  }

  // ---- password ----
  async adminResetPassword(input: { userId: string; newPassword: string }) {
    const passwordHash = await bcrypt.hash(input.newPassword, 10);

    await this.prisma.userCredentials.upsert({
      where: { userId: input.userId },
      update: { passwordHash },
      create: { userId: input.userId, passwordHash },
    });

    return true;
  }

  // ---- delete ----
  async adminDeleteUser(id: string) {
    const authoredCount = await this.prisma.quest.count({
      where: { authorId: id },
    });

    if (authoredCount > 0) {
      throw new BadRequestException(
        `Cannot delete user: user is author of ${authoredCount} quest(s). Reassign or delete quests first.`,
      );
    }

    // credentials/results удалятся каскадом (UserCredentials onDelete: Cascade,
    // QuestResult.user onDelete: Cascade), но это обеспечивается на уровне БД.
    await this.prisma.user.delete({ where: { id } });

    return true;
  }
}
