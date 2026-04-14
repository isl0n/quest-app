import { Field, ID, InputType, Int, registerEnumType } from '@nestjs/graphql';
import { SortOrder } from '@quest-app/api-data-access-prisma/gql';

/**
 * Публичные GraphQL DTO для результатов прохождения квестов.
 *
 * Важно:
 * - это НЕ Prisma-generated `QuestResultWhereInput/OrderBy...`.
 * - USER-скоуп всегда enforced server-side (USER видит только свои записи).
 */

// ---------------------------------------------------------------------------
// Active results
// ---------------------------------------------------------------------------

export enum QuestResultOrderField {
  CompletedAt = 'CompletedAt',
  Score = 'Score',
  Id = 'Id',
}

registerEnumType(QuestResultOrderField, {
  name: 'QuestResultOrderField',
});

@InputType('QuestResultOrderByInput')
export class QuestResultOrderByInputDto {
  @Field(() => QuestResultOrderField)
  field!: QuestResultOrderField;

  @Field(() => SortOrder, { defaultValue: SortOrder.desc })
  direction: SortOrder = SortOrder.desc;
}

@InputType('QuestResultFilterInput')
export class QuestResultFilterInputDto {
  @Field(() => ID, { nullable: true })
  questId?: string;

  /**
   * Только ADMIN. Для USER будет проигнорировано.
   */
  @Field(() => ID, { nullable: true })
  userId?: string;

  @Field(() => Int, { nullable: true })
  scoreMin?: number;

  @Field(() => Int, { nullable: true })
  scoreMax?: number;
}

@InputType('QuestResultListArgs')
export class QuestResultListArgsDto {
  @Field(() => Int, { nullable: true })
  skip?: number;

  @Field(() => Int, { nullable: true })
  take?: number;

  @Field(() => QuestResultFilterInputDto, { nullable: true })
  filter?: QuestResultFilterInputDto;

  @Field(() => [QuestResultOrderByInputDto], { nullable: true })
  orderBy?: QuestResultOrderByInputDto[];
}

// ---------------------------------------------------------------------------
// Archived results
// ---------------------------------------------------------------------------

export enum QuestResultArchiveOrderField {
  ArchivedAt = 'ArchivedAt',
  CompletedAt = 'CompletedAt',
  Score = 'Score',
  Id = 'Id',
}

registerEnumType(QuestResultArchiveOrderField, {
  name: 'QuestResultArchiveOrderField',
});

@InputType('QuestResultArchiveOrderByInput')
export class QuestResultArchiveOrderByInputDto {
  @Field(() => QuestResultArchiveOrderField)
  field!: QuestResultArchiveOrderField;

  @Field(() => SortOrder, { defaultValue: SortOrder.desc })
  direction: SortOrder = SortOrder.desc;
}

@InputType('QuestResultArchiveFilterInput')
export class QuestResultArchiveFilterInputDto {
  @Field(() => ID, { nullable: true })
  questId?: string;

  /**
   * Только ADMIN. Для USER будет проигнорировано.
   */
  @Field(() => ID, { nullable: true })
  userId?: string;

  /**
   * Только ADMIN. Для USER будет проигнорировано.
   */
  @Field(() => String, { nullable: true })
  userNameContains?: string;

  /**
   * Только ADMIN. Для USER будет проигнорировано.
   */
  @Field(() => String, { nullable: true })
  questTitleContains?: string;

  /**
   * Только ADMIN. Для USER будет проигнорировано.
   */
  @Field(() => ID, { nullable: true })
  archivedById?: string;

  /**
   * Только ADMIN. Для USER будет проигнорировано.
   */
  @Field(() => String, { nullable: true })
  archivedByUserNameContains?: string;

  /**
   * Только ADMIN. Для USER будет проигнорировано.
   */
  @Field(() => String, { nullable: true })
  reasonContains?: string;
}

@InputType('QuestResultArchiveListArgs')
export class QuestResultArchiveListArgsDto {
  @Field(() => Int, { nullable: true })
  skip?: number;

  @Field(() => Int, { nullable: true })
  take?: number;

  @Field(() => QuestResultArchiveFilterInputDto, { nullable: true })
  filter?: QuestResultArchiveFilterInputDto;

  @Field(() => [QuestResultArchiveOrderByInputDto], { nullable: true })
  orderBy?: QuestResultArchiveOrderByInputDto[];
}

// ---------------------------------------------------------------------------
// Convenience "my*" args
// ---------------------------------------------------------------------------

@InputType('MyQuestResultsArgs')
export class MyQuestResultsArgsDto {
  @Field(() => ID, { nullable: true })
  questId?: string;
}

@InputType('MyQuestResultArchivesArgs')
export class MyQuestResultArchivesArgsDto {
  @Field(() => ID, { nullable: true })
  questId?: string;

  @Field(() => Int, { nullable: true })
  take?: number;
}

@InputType('MyQuestTotalResultsArgs')
export class MyQuestTotalResultsArgsDto {
  @Field(() => ID, { nullable: true })
  questId?: string;

  @Field(() => Int, { nullable: true })
  take?: number;
}