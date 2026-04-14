import { ConflictException, Inject, NotFoundException, UseGuards } from '@nestjs/common';
import { Args, ID, Info, Mutation, Query, Resolver } from '@nestjs/graphql';
import type {
  FieldNode,
  FragmentDefinitionNode,
  GraphQLResolveInfo,
  SelectionNode,
  SelectionSetNode,
} from 'graphql';

import { PRISMA, PrismaService } from '@quest-app/api-data-access-prisma';
import { Quest, Role, SortOrder } from '@quest-app/api-data-access-prisma/gql';
import { Prisma } from '@quest-app/api-data-access-prisma/prisma';
import {
  CurrentUser,
  GqlAuthGuard,
  RequestUser,
  Roles,
  RolesGuard
} from '@quest-app/api-util-authz';
import { env } from '@quest-app/shared-env';

import { PassQuestInput, PassQuestPayload } from '../dto/pass-quest.input';
import {
  QuestImportInputDto,
  QuestImportPayloadDto,
  QuestImportPreviewPayloadDto,
} from '../dto/quest-import.dto';
import {
  QuestCreateInputPublic,
  QuestListArgsPublic,
  QuestOrderField,
  QuestUpdateInputPublic
} from '../dto/quest-crud.dto';
import { QuestForPassDto } from '../dto/quest-for-pass.dto';
import { QuestPageDto } from '../dto/quest-page.dto';
import { QuestPassStatusDto } from '../dto/quest-pass-status.dto';
import { QuestImportService } from '../quest-import-service/quest-import.service';
import { QuestService } from '../quest-service/quest.service';

type QuestListFindManyArgs = Pick<
  Prisma.QuestFindManyArgs,
  'skip' | 'take' | 'where' | 'orderBy'
>;

const questGraphqlInclude = {
  author: true,
  _count: {
    select: {
      questions: true,
      results: true,
      resultArchive: true
    }
  }
} satisfies Prisma.QuestInclude;

type QuestGraphqlRow = {
  id: string;
  title: string;
  description: string;
  authorId: string;
  createdAt: Date;
  isDraft: boolean;
  author?: {
    id: string;
    email: string;
    userName: string;
    role: Role;
  } | null;
  _count?: {
    questions?: number;
    results?: number;
    resultArchive?: number;
  } | null;
};

interface SelectionTree {
  [key: string]: SelectionTree;
}

@Resolver(() => Quest)
export class QuestResolver {
  constructor(
    @Inject(PRISMA) private readonly prisma: PrismaService,
    private readonly questExtra: QuestService,
    private readonly questImportService: QuestImportService
  ) {}

  // ---------------------------------------------------------------------------
  // CRUD (reads: USER+ADMIN, writes: ADMIN)
  // ---------------------------------------------------------------------------

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => QuestPageDto, { name: 'questsPage' })
  async questsPage(
    @Args('args', { type: () => QuestListArgsPublic, nullable: true })
    args: QuestListArgsPublic | null,
    @CurrentUser() user: RequestUser,
    @Info() info?: GraphQLResolveInfo,
  ): Promise<QuestPageDto> {
    const prismaArgs = this.buildFindManyArgs(args ?? undefined, user);
    const include = this.getQuestIncludeForPage(info);
    const [items, totalCount] = await Promise.all([
      this.prisma.quest.findMany({
        ...prismaArgs,
        ...(include ? { include } : {}),
      }),
      this.prisma.quest.count({
        where: prismaArgs.where
      })
    ]);

    return {
      items: items.map((row) => this.toGraphqlQuest(row)),
      totalCount
    };
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => Quest, { name: 'quest' })
  async quest(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() user: RequestUser,
    @Info() info?: GraphQLResolveInfo,
  ): Promise<Quest> {
    const include = this.getQuestIncludeForSelection(info);
    const found = await this.prisma.quest.findUnique({
      where: { id },
      ...(include ? { include } : {}),
    });

    if (!found) throw new NotFoundException('Quest not found');

    // Draft quests are not readable by USER (avoid leaking existence).
    if (found.isDraft && user.role !== 'ADMIN') {
      throw new NotFoundException('Quest not found');
    }

    return this.toGraphqlQuest(found);
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Quest, { name: 'questCreate' })
  async questCreate(
    @Args('input', { type: () => QuestCreateInputPublic })
    input: QuestCreateInputPublic,
    @CurrentUser() user: RequestUser,
    @Info() info?: GraphQLResolveInfo,
  ): Promise<Quest> {
    const normalizedTitle = this.normalizeQuestTitle(input.title);
    const include = this.getQuestIncludeForSelection(info);

    await this.ensureQuestTitleIsAvailable(normalizedTitle);

    try {
      // Business rule: quests are created as drafts and must be published explicitly
      const created = await this.prisma.quest.create({
        data: {
          title: normalizedTitle,
          description: input.description,
          isDraft: true,
          author: { connect: { id: user.id } }
        },
        ...(include ? { include } : {}),
      });

      return this.toGraphqlQuest(created);
    } catch (error) {
      this.rethrowQuestTitleConflict(error);
      throw error;
    }
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Quest, { name: 'questUpdate' })
  async questUpdate(
    @Args('id', { type: () => ID }) id: string,
    @Args('input', { type: () => QuestUpdateInputPublic })
    input: QuestUpdateInputPublic,
    @Info() info?: GraphQLResolveInfo,
  ): Promise<Quest> {
    const data: Prisma.QuestUpdateInput = {};
    const include = this.getQuestIncludeForSelection(info);

    if (typeof input.title === 'string') {
      const normalizedTitle = this.normalizeQuestTitle(input.title);
      await this.ensureQuestTitleIsAvailable(normalizedTitle, id);
      data.title = normalizedTitle;
    }

    if (typeof input.description === 'string') {
      data.description = input.description;
    }

    if (typeof input.isDraft === 'boolean') {
      data.isDraft = input.isDraft;
    }

    try {
      const updated = await this.prisma.quest.update({
        where: { id },
        data,
        ...(include ? { include } : {}),
      });

      return this.toGraphqlQuest(updated);
    } catch (error) {
      this.rethrowQuestTitleConflict(error);
      throw error;
    }
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => Quest, { name: 'questDelete' })
  async questDelete(
    @Args('id', { type: () => ID }) id: string,
    @Info() info?: GraphQLResolveInfo,
  ): Promise<Quest> {
    const include = this.getQuestIncludeForSelection(info);
    const deleted = await this.prisma.quest.delete({
      where: { id },
      ...(include ? { include } : {}),
    });

    return this.toGraphqlQuest(deleted);
  }


  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => QuestImportPreviewPayloadDto, { name: 'questImportPreview' })
  async questImportPreview(
    @Args('input', { type: () => QuestImportInputDto })
    input: QuestImportInputDto,
  ): Promise<QuestImportPreviewPayloadDto> {
    return this.questImportService.preview(input);
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Mutation(() => QuestImportPayloadDto, { name: 'questImport' })
  async questImport(
    @Args('input', { type: () => QuestImportInputDto })
    input: QuestImportInputDto,
    @CurrentUser() user: RequestUser,
    @Info() info?: GraphQLResolveInfo,
  ): Promise<QuestImportPayloadDto> {
    const imported = await this.questImportService.import(
      input,
      user,
      this.getQuestIncludeForImportPayload(info),
    );

    return {
      importedCount: imported.importedCount,
      quests: imported.quests.map((quest) => this.toGraphqlQuest(quest)),
    };
  }

  // ---------------------------------------------------------------------------
  // Passing flow (USER+ADMIN)
  // ---------------------------------------------------------------------------

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => QuestPassStatusDto, { name: 'questPassStatus' })
  async questPassStatus(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() user: RequestUser
  ): Promise<QuestPassStatusDto> {
    return this.questExtra.questPassStatus(id, user);
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Query(() => QuestForPassDto, { name: 'questForPass' })
  async questForPass(
    @Args('id', { type: () => ID }) id: string,
    @CurrentUser() user: RequestUser
  ): Promise<QuestForPassDto> {
    return this.questExtra.questForPass(id, user);
  }

  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('USER', 'ADMIN')
  @Mutation(() => PassQuestPayload, { name: 'questPass' })
  async questPass(
    @Args('input', { type: () => PassQuestInput }) input: PassQuestInput,
    @CurrentUser() user: RequestUser
  ): Promise<PassQuestPayload> {
    return this.questExtra.passQuest(input, user);
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private normalizeQuestTitle(title: string): string {
    return title.trim();
  }

  private async ensureQuestTitleIsAvailable(
    title: string,
    excludeQuestId?: string
  ): Promise<void> {
    const existing = await this.prisma.quest.findFirst({
      where: {
        title: {
          equals: title,
          mode: Prisma.QueryMode.insensitive
        },
        ...(excludeQuestId
          ? {
              NOT: {
                id: excludeQuestId
              }
            }
          : {})
      },
      select: {
        id: true
      }
    });

    if (existing) {
      throw new ConflictException('Quest title already exists');
    }
  }

  private rethrowQuestTitleConflict(error: unknown): never | void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('Quest title already exists');
    }
  }

  private toGraphqlQuest(row: QuestGraphqlRow): Quest {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      authorId: row.authorId,
      createdAt: row.createdAt,
      isDraft: row.isDraft,
      ...(row.author
        ? {
            author: {
              id: row.author.id,
              email: row.author.email,
              userName: row.author.userName,
              role: row.author.role,
            },
          }
        : {}),
      ...(row._count
        ? {
            _count: {
              questions: row._count.questions ?? 0,
              results: row._count.results ?? 0,
              resultArchive: row._count.resultArchive ?? 0,
            },
          }
        : {}),
    } as Quest;
  }

  private getQuestIncludeForPage(
    info?: GraphQLResolveInfo,
  ): Prisma.QuestInclude | undefined {
    if (!info) {
      return questGraphqlInclude;
    }

    const selectionTree = this.buildSelectionTreeFromNodes(
      info.fieldNodes,
      info.fragments,
    );

    return this.buildQuestInclude(selectionTree['items']);
  }

  private getQuestIncludeForSelection(
    info?: GraphQLResolveInfo,
  ): Prisma.QuestInclude | undefined {
    if (!info) {
      return questGraphqlInclude;
    }

    return this.buildQuestInclude(
      this.buildSelectionTreeFromNodes(info.fieldNodes, info.fragments),
    );
  }

  private getQuestIncludeForImportPayload(
    info?: GraphQLResolveInfo,
  ): Prisma.QuestInclude {
    if (!info) {
      return questGraphqlInclude;
    }

    return (
      this.buildQuestInclude(
        this.buildSelectionTreeFromNodes(info.fieldNodes, info.fragments)['quests'],
      ) ?? questGraphqlInclude
    );
  }

  private buildQuestInclude(
    selectionTree: SelectionTree | undefined,
  ): Prisma.QuestInclude | undefined {
    if (!selectionTree) {
      return undefined;
    }

    const include: Prisma.QuestInclude = {};

    if (selectionTree['author']) {
      include.author = true;
    }

    if (selectionTree['_count']) {
      const countSelection = selectionTree['_count'];
      const countSelect: Record<string, true> = {};

      if (countSelection['questions']) {
        countSelect['questions'] = true;
      }

      if (countSelection['results']) {
        countSelect['results'] = true;
      }

      if (countSelection['resultArchive']) {
        countSelect['resultArchive'] = true;
      }

      if (Object.keys(countSelect).length > 0) {
        include._count = {
          select: countSelect,
        };
      }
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

  private buildFindManyArgs(
    args: QuestListArgsPublic | undefined,
    user: RequestUser
  ): QuestListFindManyArgs {
    const out: QuestListFindManyArgs = {};

    if (typeof args?.skip === 'number') out.skip = args.skip;

    if (typeof args?.take === 'number') {
      out.take = Math.min(args.take, env.OUT_LIMIT);
    }

    const whereParts: Prisma.QuestWhereInput[] = [];

    // USER sees only published quests.
    if (user.role !== 'ADMIN') {
      whereParts.push({ isDraft: false });
    }

    if (
      typeof args?.filter?.titleContains === 'string' &&
      args.filter.titleContains.trim()
    ) {
      whereParts.push({
        title: {
          contains: args.filter.titleContains,
          mode: Prisma.QueryMode.insensitive
        }
      });
    }

    // ADMIN-only filters
    if (user.role === 'ADMIN') {
      if (typeof args?.filter?.isDraft === 'boolean') {
        whereParts.push({ isDraft: args.filter.isDraft });
      }
      if (typeof args?.filter?.authorId === 'string') {
        whereParts.push({ authorId: args.filter.authorId });
      }
    }

    if (whereParts.length === 1) out.where = whereParts[0];
    if (whereParts.length > 1) out.where = { AND: whereParts };

    const orderBy = this.mapOrderBy(args?.orderBy);
    out.orderBy = orderBy.length ? orderBy : [{ title: SortOrder.asc }];

    return out;
  }

  private mapOrderBy(
    orderBy: Array<{ field: QuestOrderField; direction: SortOrder }> | undefined
  ): Prisma.QuestOrderByWithRelationInput[] {
    if (!orderBy?.length) return [];

    return orderBy.map((x) => {
      switch (x.field) {
        case QuestOrderField.CreatedAt:
          return { createdAt: x.direction };
        case QuestOrderField.Title:
        default:
          return { title: x.direction };
      }
    });
  }
}
