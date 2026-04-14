import { Inject, UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { PRISMA, PrismaService } from '@quest-app/api-data-access-prisma';
import { Answer, SortOrder } from '@quest-app/api-data-access-prisma/gql';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import { GqlAuthGuard, Roles, RolesGuard } from '@quest-app/api-util-authz';
import { env } from '@quest-app/shared-env';
import {
  AnswerCreateInputDto,
  AnswerListArgs,
  AnswerOrderField,
  AnswerUpdateInputDto,
} from '../dto/answer-crud.dto';

@Resolver(() => Answer)
export class AnswerResolver {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------------------
  // Admin CRUD (answers expose isCorrect, so keep ADMIN-only)
  // ---------------------------------------------------------------------------

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Query(() => [Answer], { name: 'answers' })
  async answers(
    @Args('args', { type: () => AnswerListArgs, nullable: true })
    args: AnswerListArgs | null,
  ): Promise<Answer[]> {
    return this.prisma.answer.findMany(
      this.buildFindManyArgs(args ?? undefined),
    );
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Query(() => Answer, { name: 'answer', nullable: true })
  async answer(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<Answer | null> {
    return this.prisma.answer.findUnique({ where: { id } });
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Answer, { name: 'answerCreate' })
  async answerCreate(
    @Args('input', { type: () => AnswerCreateInputDto })
    input: AnswerCreateInputDto,
  ): Promise<Answer> {
    return this.prisma.answer.create({
      data: {
        text: input.text,
        isCorrect: input.isCorrect ?? false,
        question: { connect: { id: input.questionId } },
      },
    });
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Answer, { name: 'answerUpdate' })
  async answerUpdate(
    @Args('id', { type: () => ID }) id: string,
    @Args('input', { type: () => AnswerUpdateInputDto })
    input: AnswerUpdateInputDto,
  ): Promise<Answer> {
    const data: Prisma.AnswerUpdateInput = {};
    if (typeof input.text === 'string') data.text = input.text;
    if (typeof input.isCorrect === 'boolean') data.isCorrect = input.isCorrect;

    return this.prisma.answer.update({ where: { id }, data });
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Answer, { name: 'answerDelete' })
  async answerDelete(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<Answer> {
    return this.prisma.answer.delete({ where: { id } });
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private buildFindManyArgs(
    args: AnswerListArgs | undefined,
  ): Prisma.AnswerFindManyArgs {
    const out: Prisma.AnswerFindManyArgs = {};

    if (typeof args?.skip === 'number') out.skip = args.skip;

    if (typeof args?.take === 'number') {
      out.take = Math.min(args.take, env.OUT_LIMIT);
    }

    const whereParts: Prisma.AnswerWhereInput[] = [];

    if (typeof args?.filter?.questionId === 'string') {
      whereParts.push({ questionId: args.filter.questionId });
    }

    if (args?.filter?.questionIdIn?.length) {
      whereParts.push({
        questionId: {
          in: args.filter.questionIdIn,
        },
      });
    }

    if (typeof args?.filter?.isCorrect === 'boolean') {
      whereParts.push({ isCorrect: args.filter.isCorrect });
    }

    if (
      typeof args?.filter?.textContains === 'string' &&
      args.filter.textContains.trim()
    ) {
      whereParts.push({
        text: {
          contains: args.filter.textContains,
          mode: Prisma.QueryMode.insensitive,
        },
      });
    }

    if (whereParts.length === 1) out.where = whereParts[0];
    if (whereParts.length > 1) out.where = { AND: whereParts };

    const orderBy = this.mapOrderBy(args?.orderBy);
    out.orderBy = orderBy.length
      ? orderBy
      : [{ questionId: SortOrder.asc }, { text: SortOrder.asc }];

    return out;
  }

  private mapOrderBy(
    orderBy:
      | Array<{ field: AnswerOrderField; direction: SortOrder }>
      | undefined,
  ): Prisma.AnswerOrderByWithRelationInput[] {
    if (!orderBy?.length) return [];

    return orderBy.map((x) => {
      switch (x.field) {
        case AnswerOrderField.Text:
          return { text: x.direction };
        case AnswerOrderField.IsCorrect:
          return { isCorrect: x.direction };
        case AnswerOrderField.QuestionId:
        default:
          return { questionId: x.direction };
      }
    });
  }
}
