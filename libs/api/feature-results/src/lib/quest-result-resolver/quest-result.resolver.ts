import {
  ForbiddenException,
  Inject,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { Args, ID, Info, Mutation, Query, Resolver } from '@nestjs/graphql';
import type {
  FieldNode,
  FragmentDefinitionNode,
  GraphQLResolveInfo,
  SelectionNode,
  SelectionSetNode,
} from 'graphql';
import { PRISMA, PrismaService } from '@quest-app/api-data-access-prisma';
import {
  CurrentUser,
  GqlAuthGuard,
  RequestUser,
  Roles,
  RolesGuard,
} from '@quest-app/api-util-authz';
import {
  QuestResult,
  QuestResultArchive,
  SortOrder,
} from '@quest-app/api-data-access-prisma/gql';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import { QuestResultArchiveCreateInput } from '../dto/quest-result-archive-create.input';
import { QuestResultPageDto } from '../dto/quest-result-page.dto';
import { QuestResultArchivePageDto } from '../dto/quest-result-archive-page.dto';
import {
  MyQuestResultArchivesArgsDto,
  MyQuestResultsArgsDto,
  MyQuestTotalResultsArgsDto,
  QuestResultArchiveListArgsDto,
  QuestResultArchiveOrderField,
  QuestResultListArgsDto,
  QuestResultOrderField,
} from '../dto/quest-result.dto';
import { env } from '@quest-app/shared-env';

interface SelectionTree {
  [key: string]: SelectionTree;
}

@Resolver()
export class QuestResultResolver {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  private readonly questResultInclude = {
    user: true,
    quest: true,
  } satisfies Prisma.QuestResultInclude;

  private readonly questResultArchiveInclude = {
    user: true,
    quest: true,
    archivedBy: true,
  } satisfies Prisma.QuestResultArchiveInclude;

  private readonly questResultArchiveIncludeForTotal = {
    user: true,
    quest: true,
  } satisfies Prisma.QuestResultArchiveInclude;

  // -------------------------
  // ACTIVE RESULTS (USER + ADMIN)
  // -------------------------

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => QuestResultPageDto, { name: 'questResultsPage' })
  async questResultsPage(
    @CurrentUser() user: RequestUser,
    @Args('args', { type: () => QuestResultListArgsDto, nullable: true })
    args?: QuestResultListArgsDto,
    @Info() info?: GraphQLResolveInfo,
  ): Promise<QuestResultPageDto> {
    const findManyArgs = this.buildQuestResultFindManyArgs(
      user,
      args,
      this.getQuestResultIncludeForPage(info),
    );
    const [items, totalCount] = await Promise.all([
      this.prisma.questResult.findMany(findManyArgs),
      this.prisma.questResult.count({ where: findManyArgs.where }),
    ]);

    return { items, totalCount };
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => QuestResult, { name: 'questResult' })
  async questResult(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() user: RequestUser,
    @Info() info?: GraphQLResolveInfo,
  ) {
    const include = this.getQuestResultIncludeForSelection(info);
    const qr = await this.prisma.questResult.findUnique({
      where: { id },
      ...(include ? { include } : {}),
    });
    if (!qr) throw new NotFoundException('QuestResult not found');

    if (user.role !== 'ADMIN' && qr.userId !== user.id) {
      throw new ForbiddenException();
    }

    return qr;
  }

  // -------------------------
  // ARCHIVE MUTATION (ADMIN)
  // -------------------------

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => QuestResultArchive, { name: 'questResultArchiveCreate' })
  async questResultArchiveCreate(
    @Args('input', { type: () => QuestResultArchiveCreateInput })
    input: QuestResultArchiveCreateInput,
    @CurrentUser() admin: RequestUser,
    @Info() info?: GraphQLResolveInfo,
  ) {
    const qr = await this.prisma.questResult.findUnique({
      where: { id: input.questResultId },
    });
    if (!qr) throw new NotFoundException('QuestResult not found');

    const include = this.getQuestResultArchiveIncludeForSelection(info);

    return this.prisma.$transaction(async (tx) => {
      const archived = await tx.questResultArchive.create({
        data: {
          userId: qr.userId,
          questId: qr.questId,
          score: qr.score,
          completedAt: qr.completedAt,
          archivedById: admin.id, // onDelete: SetNull
          reason: input.reason ?? null,
        },
        ...(include ? { include } : {}),
      });

      await tx.questResult.delete({ where: { id: qr.id } });

      return archived;
    });
  }

  // -------------------------
  // ARCHIVE READ
  // -------------------------

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => QuestResultArchivePageDto, { name: 'questResultArchivesPage' })
  async questResultArchivesPage(
    @CurrentUser() user: RequestUser,
    @Args('args', {
      type: () => QuestResultArchiveListArgsDto,
      nullable: true,
    })
    args?: QuestResultArchiveListArgsDto,
    @Info() info?: GraphQLResolveInfo,
  ): Promise<QuestResultArchivePageDto> {
    const findManyArgs = this.buildQuestResultArchiveFindManyArgs(
      user,
      args,
      this.getQuestResultArchiveIncludeForPage(info),
    );
    const [items, totalCount] = await Promise.all([
      this.prisma.questResultArchive.findMany(findManyArgs),
      this.prisma.questResultArchive.count({ where: findManyArgs.where }),
    ]);

    return { items, totalCount };
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => QuestResultArchive, { name: 'questResultArchive' })
  async questResultArchive(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() user: RequestUser,
    @Info() info?: GraphQLResolveInfo,
  ) {
    const include = this.getQuestResultArchiveIncludeForSelection(info);
    const a = await this.prisma.questResultArchive.findUnique({
      where: { id },
      ...(include ? { include } : {}),
    });
    if (!a) throw new NotFoundException('QuestResultArchive not found');

    if (user.role !== 'ADMIN' && a.userId !== user.id) {
      throw new ForbiddenException();
    }

    return a;
  }

  // -------------------------
  // MY RESULTS
  // -------------------------

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => [QuestResult], { name: 'myQuestResults' })
  async myQuestResults(
    @CurrentUser() user: RequestUser,
    @Args('args', { type: () => MyQuestResultsArgsDto, nullable: true })
    args?: MyQuestResultsArgsDto,
    @Info() info?: GraphQLResolveInfo,
  ) {
    const include = this.getQuestResultIncludeForSelection(info);

    return this.prisma.questResult.findMany({
      where: {
        userId: user.id,
        ...(args?.questId ? { questId: args.questId } : {}),
      },
      orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
      ...(include ? { include } : {}),
    });
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => [QuestResultArchive], { name: 'myQuestResultArchives' })
  async myQuestResultArchives(
    @CurrentUser() user: RequestUser,
    @Args('args', {
      type: () => MyQuestResultArchivesArgsDto,
      nullable: true,
    })
    args?: MyQuestResultArchivesArgsDto,
    @Info() info?: GraphQLResolveInfo,
  ) {
    const safeTake =
      typeof args?.take === 'number'
        ? Math.min(args.take, env.OUT_LIMIT)
        : undefined;
    const include = this.getQuestResultArchiveIncludeForSelection(info);

    return this.prisma.questResultArchive.findMany({
      take: safeTake,
      where: {
        userId: user.id,
        ...(args?.questId ? { questId: args.questId } : {}),
      },
      orderBy: [{ archivedAt: 'desc' }, { id: 'desc' }],
      ...(include ? { include } : {}),
    });
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => [QuestResult], { name: 'myQuestTotalResults' })
  async myQuestTotalResults(
    @CurrentUser() user: RequestUser,
    @Args('args', { type: () => MyQuestTotalResultsArgsDto, nullable: true })
    args?: MyQuestTotalResultsArgsDto,
    @Info() info?: GraphQLResolveInfo,
  ) {
    const safeTake =
      typeof args?.take === 'number'
        ? Math.min(Math.max(args.take, 1), env.OUT_LIMIT)
        : env.OUT_MY_TOTAL_RESULTS_LIMIT;

    const whereBase = {
      userId: user.id,
      ...(args?.questId ? { questId: args.questId } : {}),
    };

    const perSourceTake = safeTake;
    const activeInclude = this.getQuestResultIncludeForSelection(info);
    const archivedInclude =
      this.getQuestResultArchiveIncludeForQuestResultSelection(info);

    const [active, archived] = await Promise.all([
      this.prisma.questResult.findMany({
        where: whereBase,
        orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
        take: perSourceTake,
        ...(activeInclude ? { include: activeInclude } : {}),
      }),
      this.prisma.questResultArchive.findMany({
        where: whereBase,
        orderBy: [{ completedAt: 'desc' }, { id: 'desc' }],
        take: perSourceTake,
        ...(archivedInclude ? { include: archivedInclude } : {}),
      }),
    ]);

    const archivedAsQuestResult = archived.map((r) => ({
      id: r.id,
      userId: r.userId,
      questId: r.questId,
      score: r.score,
      completedAt: r.completedAt,
      ...('user' in r ? { user: r.user } : {}),
      ...('quest' in r ? { quest: r.quest } : {}),
    }));

    const merged = [...active, ...archivedAsQuestResult]
      .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
      .slice(0, safeTake);

    return merged as QuestResult[];
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private buildQuestResultFindManyArgs(
    user: RequestUser,
    args?: QuestResultListArgsDto,
    include: Prisma.QuestResultInclude | undefined = this.questResultInclude,
  ): Prisma.QuestResultFindManyArgs {
    const out: Prisma.QuestResultFindManyArgs = include ? { include } : {};

    if (typeof args?.skip === 'number') out.skip = args.skip;
    if (typeof args?.take === 'number') {
      out.take = Math.min(args.take, env.OUT_LIMIT);
    }

    const whereParts: Prisma.QuestResultWhereInput[] = [];

    if (user.role !== 'ADMIN') {
      whereParts.push({ userId: user.id });
    }

    if (args?.filter?.questId) {
      whereParts.push({ questId: args.filter.questId });
    }

    if (typeof args?.filter?.scoreMin === 'number') {
      whereParts.push({ score: { gte: args.filter.scoreMin } });
    }
    if (typeof args?.filter?.scoreMax === 'number') {
      whereParts.push({ score: { lte: args.filter.scoreMax } });
    }

    if (user.role === 'ADMIN' && args?.filter?.userId) {
      whereParts.push({ userId: args.filter.userId });
    }

    if (whereParts.length === 1) out.where = whereParts[0];
    if (whereParts.length > 1) out.where = { AND: whereParts };
    if (whereParts.length === 0) out.where = {};

    const orderBy = this.mapQuestResultOrderBy(args?.orderBy);
    out.orderBy = orderBy.length
      ? orderBy
      : [{ completedAt: SortOrder.desc }, { id: SortOrder.desc }];

    return out;
  }

  private mapQuestResultOrderBy(
    orderBy:
      | Array<{ field: QuestResultOrderField; direction: SortOrder }>
      | undefined,
  ): Prisma.QuestResultOrderByWithRelationInput[] {
    if (!orderBy?.length) return [];

    return orderBy.map((x) => {
      switch (x.field) {
        case QuestResultOrderField.Score:
          return { score: x.direction };
        case QuestResultOrderField.Id:
          return { id: x.direction };
        case QuestResultOrderField.CompletedAt:
        default:
          return { completedAt: x.direction };
      }
    });
  }

  private buildQuestResultArchiveFindManyArgs(
    user: RequestUser,
    args?: QuestResultArchiveListArgsDto,
    include: Prisma.QuestResultArchiveInclude | undefined = this.questResultArchiveInclude,
  ): Prisma.QuestResultArchiveFindManyArgs {
    const out: Prisma.QuestResultArchiveFindManyArgs = include ? { include } : {};

    if (typeof args?.skip === 'number') out.skip = args.skip;
    if (typeof args?.take === 'number') {
      out.take = Math.min(args.take, env.OUT_LIMIT);
    }

    const whereParts: Prisma.QuestResultArchiveWhereInput[] = [];

    if (user.role !== 'ADMIN') {
      whereParts.push({ userId: user.id });
    }

    if (args?.filter?.questId) {
      whereParts.push({ questId: args.filter.questId });
    }

    if (user.role === 'ADMIN') {
      if (args?.filter?.userId) {
        whereParts.push({ userId: args.filter.userId });
      }

      const userNameContains = this.normalizeContainsFilter(
        args?.filter?.userNameContains,
      );
      if (userNameContains) {
        whereParts.push({
          user: {
            is: {
              userName: {
                contains: userNameContains,
                mode: Prisma.QueryMode.insensitive,
              },
            },
          },
        });
      }

      const questTitleContains = this.normalizeContainsFilter(
        args?.filter?.questTitleContains,
      );
      if (questTitleContains) {
        whereParts.push({
          quest: {
            is: {
              title: {
                contains: questTitleContains,
                mode: Prisma.QueryMode.insensitive,
              },
            },
          },
        });
      }

      if (args?.filter?.archivedById) {
        whereParts.push({ archivedById: args.filter.archivedById });
      }

      const archivedByUserNameContains = this.normalizeContainsFilter(
        args?.filter?.archivedByUserNameContains,
      );
      if (archivedByUserNameContains) {
        whereParts.push({
          archivedBy: {
            is: {
              userName: {
                contains: archivedByUserNameContains,
                mode: Prisma.QueryMode.insensitive,
              },
            },
          },
        });
      }

      const reasonContains = this.normalizeContainsFilter(
        args?.filter?.reasonContains,
      );
      if (reasonContains) {
        whereParts.push({
          reason: {
            contains: reasonContains,
            mode: Prisma.QueryMode.insensitive,
          },
        });
      }
    }

    if (whereParts.length === 1) out.where = whereParts[0];
    if (whereParts.length > 1) out.where = { AND: whereParts };
    if (whereParts.length === 0) out.where = {};

    const orderBy = this.mapQuestResultArchiveOrderBy(args?.orderBy);
    out.orderBy = orderBy.length
      ? orderBy
      : [{ archivedAt: SortOrder.desc }, { id: SortOrder.desc }];

    return out;
  }

  private mapQuestResultArchiveOrderBy(
    orderBy:
      | Array<{ field: QuestResultArchiveOrderField; direction: SortOrder }>
      | undefined,
  ): Prisma.QuestResultArchiveOrderByWithRelationInput[] {
    if (!orderBy?.length) return [];

    return orderBy.map((x) => {
      switch (x.field) {
        case QuestResultArchiveOrderField.Score:
          return { score: x.direction };
        case QuestResultArchiveOrderField.Id:
          return { id: x.direction };
        case QuestResultArchiveOrderField.CompletedAt:
          return { completedAt: x.direction };
        case QuestResultArchiveOrderField.ArchivedAt:
        default:
          return { archivedAt: x.direction };
      }
    });
  }

  private normalizeContainsFilter(value?: string): string | undefined {
    const normalized = value?.trim();
    return normalized ? normalized : undefined;
  }

  private getQuestResultIncludeForPage(
    info?: GraphQLResolveInfo,
  ): Prisma.QuestResultInclude | undefined {
    if (!info) {
      return this.questResultInclude;
    }

    const selectionTree = this.buildSelectionTreeFromNodes(
      info.fieldNodes,
      info.fragments,
    );

    return this.buildQuestResultInclude(selectionTree['items']);
  }

  private getQuestResultIncludeForSelection(
    info?: GraphQLResolveInfo,
  ): Prisma.QuestResultInclude | undefined {
    if (!info) {
      return this.questResultInclude;
    }

    return this.buildQuestResultInclude(
      this.buildSelectionTreeFromNodes(info.fieldNodes, info.fragments),
    );
  }

  private getQuestResultArchiveIncludeForPage(
    info?: GraphQLResolveInfo,
  ): Prisma.QuestResultArchiveInclude | undefined {
    if (!info) {
      return this.questResultArchiveInclude;
    }

    const selectionTree = this.buildSelectionTreeFromNodes(
      info.fieldNodes,
      info.fragments,
    );

    return this.buildQuestResultArchiveInclude(selectionTree['items']);
  }

  private getQuestResultArchiveIncludeForSelection(
    info?: GraphQLResolveInfo,
  ): Prisma.QuestResultArchiveInclude | undefined {
    if (!info) {
      return this.questResultArchiveInclude;
    }

    return this.buildQuestResultArchiveInclude(
      this.buildSelectionTreeFromNodes(info.fieldNodes, info.fragments),
    );
  }

  private getQuestResultArchiveIncludeForQuestResultSelection(
    info?: GraphQLResolveInfo,
  ): Prisma.QuestResultArchiveInclude | undefined {
    if (!info) {
      return this.questResultArchiveIncludeForTotal;
    }

    return this.buildQuestResultArchiveInclude(
      this.buildSelectionTreeFromNodes(info.fieldNodes, info.fragments),
      false,
    );
  }

  private buildQuestResultInclude(
    selectionTree: SelectionTree | undefined,
  ): Prisma.QuestResultInclude | undefined {
    if (!selectionTree) {
      return undefined;
    }

    const include: Prisma.QuestResultInclude = {};

    if (selectionTree['user']) {
      include.user = this.buildUserRelationArg(selectionTree['user']);
    }

    if (selectionTree['quest']) {
      include.quest = this.buildQuestRelationArg(selectionTree['quest']);
    }

    return Object.keys(include).length > 0 ? include : undefined;
  }

  private buildQuestResultArchiveInclude(
    selectionTree: SelectionTree | undefined,
    includeArchivedBy = true,
  ): Prisma.QuestResultArchiveInclude | undefined {
    if (!selectionTree) {
      return undefined;
    }

    const include: Prisma.QuestResultArchiveInclude = {};

    if (selectionTree['user']) {
      include.user = this.buildUserRelationArg(selectionTree['user']);
    }

    if (selectionTree['quest']) {
      include.quest = this.buildQuestRelationArg(selectionTree['quest']);
    }

    if (includeArchivedBy && selectionTree['archivedBy']) {
      include.archivedBy = this.buildUserRelationArg(selectionTree['archivedBy']);
    }

    return Object.keys(include).length > 0 ? include : undefined;
  }

  private buildSelectionTreeFromNodes(
    nodes: readonly FieldNode[],
    fragments: Record<string, FragmentDefinitionNode>,
  ): SelectionTree {
    const tree: SelectionTree = {};

    for (const node of nodes) {
      this.mergeSelectionSetIntoTree(tree, node.selectionSet, fragments);
    }

    return tree;
  }

  private mergeSelectionSetIntoTree(
    target: SelectionTree,
    selectionSet: SelectionSetNode | undefined,
    fragments: Record<string, FragmentDefinitionNode>,
  ): void {
    if (!selectionSet) {
      return;
    }

    for (const selection of selectionSet.selections) {
      this.mergeSelectionIntoTree(target, selection, fragments);
    }
  }

  private mergeSelectionIntoTree(
    target: SelectionTree,
    selection: SelectionNode,
    fragments: Record<string, FragmentDefinitionNode>,
  ): void {
    switch (selection.kind) {
      case 'Field': {
        const fieldName = selection.name.value;
        const fieldTree = (target[fieldName] ??= {});
        this.mergeSelectionSetIntoTree(
          fieldTree,
          selection.selectionSet,
          fragments,
        );
        break;
      }
      case 'InlineFragment':
        this.mergeSelectionSetIntoTree(target, selection.selectionSet, fragments);
        break;
      case 'FragmentSpread': {
        const fragment = fragments[selection.name.value];

        if (fragment) {
          this.mergeSelectionSetIntoTree(target, fragment.selectionSet, fragments);
        }
        break;
      }
    }
  }

  private buildUserRelationArg(
    selectionTree: SelectionTree,
  ): true | Prisma.UserDefaultArgs {
    const select = this.buildUserScalarSelect(selectionTree);
    return select ? { select } : true;
  }

  private buildQuestRelationArg(
    selectionTree: SelectionTree,
  ): true | Prisma.QuestDefaultArgs {
    const select = this.buildQuestScalarSelect(selectionTree);
    return select ? { select } : true;
  }

  private buildUserScalarSelect(
    selectionTree: SelectionTree,
  ): Prisma.UserSelect | undefined {
    const allowedScalarKeys = ['id', 'email', 'userName', 'role'];

    if (
      Object.keys(selectionTree).some(
        (key) => !allowedScalarKeys.includes(key),
      )
    ) {
      return undefined;
    }

    const select: Prisma.UserSelect = {};

    if (selectionTree['id']) {
      select.id = true;
    }

    if (selectionTree['email']) {
      select.email = true;
    }

    if (selectionTree['userName']) {
      select.userName = true;
    }

    if (selectionTree['role']) {
      select.role = true;
    }

    return Object.keys(select).length > 0 ? select : undefined;
  }

  private buildQuestScalarSelect(
    selectionTree: SelectionTree,
  ): Prisma.QuestSelect | undefined {
    const allowedScalarKeys = [
      'id',
      'title',
      'description',
      'authorId',
      'createdAt',
      'isDraft',
    ];

    if (
      Object.keys(selectionTree).some(
        (key) => !allowedScalarKeys.includes(key),
      )
    ) {
      return undefined;
    }

    const select: Prisma.QuestSelect = {};

    if (selectionTree['id']) {
      select.id = true;
    }

    if (selectionTree['title']) {
      select.title = true;
    }

    if (selectionTree['description']) {
      select.description = true;
    }

    if (selectionTree['authorId']) {
      select.authorId = true;
    }

    if (selectionTree['createdAt']) {
      select.createdAt = true;
    }

    if (selectionTree['isDraft']) {
      select.isDraft = true;
    }

    return Object.keys(select).length > 0 ? select : undefined;
  }
}
