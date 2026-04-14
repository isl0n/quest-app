import { Inject, UseGuards } from '@nestjs/common';
import {
  Args,
  ID,
  Mutation,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { PRISMA, PrismaService } from '@quest-app/api-data-access-prisma';
import { Question, QuestionCount, SortOrder } from '@quest-app/api-data-access-prisma/gql';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import { GqlAuthGuard, Roles, RolesGuard } from '@quest-app/api-util-authz';
import { env } from '@quest-app/shared-env';
import {
  QuestionCreateInputDto,
  QuestionListArgs,
  QuestionOrderField,
  QuestionUpdateInputDto,
} from '../dto/question-crud.dto';
import { QuestionOrderService } from '../question-service/question-order.service';
import { QuestionCountLoader } from './question-count.loader';

@Resolver(() => Question)
export class QuestionResolver {
  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaService,
    private readonly questionCountLoader: QuestionCountLoader,
    private readonly questionOrderService: QuestionOrderService,
  ) {}

  // ---------------------------------------------------------------------------
  // Admin CRUD (questions/answers expose isCorrect, so keep ADMIN-only)
  // ---------------------------------------------------------------------------

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Query(() => [Question], { name: 'questions' })
  async questions(
    @Args('args', { type: () => QuestionListArgs, nullable: true })
    args: QuestionListArgs | null,
  ): Promise<Question[]> {
    return this.prisma.question.findMany(
      this.buildFindManyArgs(args ?? undefined),
    );
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Query(() => Question, { name: 'question', nullable: true })
  async question(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<Question | null> {
    return this.prisma.question.findUnique({ where: { id } });
  }

  @ResolveField(() => QuestionCount, { name: '_count' })
  async resolveCount(
    @Parent() question: Pick<Question, 'id'>,
  ): Promise<QuestionCount> {
    return {
      answers: await this.questionCountLoader.loadAnswersCount(question.id),
    };
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Question, { name: 'questionCreate' })
  async questionCreate(
    @Args('input', { type: () => QuestionCreateInputDto })
    input: QuestionCreateInputDto,
  ): Promise<Question> {
    return this.questionOrderService.createQuestion(input);
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Question, { name: 'questionUpdate' })
  async questionUpdate(
    @Args('id', { type: () => ID }) id: string,
    @Args('input', { type: () => QuestionUpdateInputDto })
    input: QuestionUpdateInputDto,
  ): Promise<Question> {
    return this.questionOrderService.updateQuestion(id, input);
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Question, { name: 'questionDelete' })
  async questionDelete(
    @Args('id', { type: () => ID }) id: string,
  ): Promise<Question> {
    return this.questionOrderService.deleteQuestion(id);
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private buildFindManyArgs(
    args: QuestionListArgs | undefined,
  ): Prisma.QuestionFindManyArgs {
    const out: Prisma.QuestionFindManyArgs = {};

    if (typeof args?.skip === 'number') out.skip = args.skip;

    if (typeof args?.take === 'number') {
      out.take = Math.min(args.take, env.OUT_LIMIT);
    }

    const whereParts: Prisma.QuestionWhereInput[] = [];

    if (typeof args?.filter?.questId === 'string') {
      whereParts.push({ questId: args.filter.questId });
    }

    if (typeof args?.filter?.order === 'number') {
      whereParts.push({ order: args.filter.order });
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
      : [{ questId: SortOrder.asc }, { order: SortOrder.asc }];

    return out;
  }

  private mapOrderBy(
    orderBy:
      | Array<{ field: QuestionOrderField; direction: SortOrder }>
      | undefined,
  ): Prisma.QuestionOrderByWithRelationInput[] {
    if (!orderBy?.length) return [];

    return orderBy.map((x) => {
      switch (x.field) {
        case QuestionOrderField.Order:
          return { order: x.direction };
        case QuestionOrderField.Text:
          return { text: x.direction };
        case QuestionOrderField.QuestId:
        default:
          return { questId: x.direction };
      }
    });
  }
}
