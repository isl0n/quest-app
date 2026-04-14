import { Field, ID, InputType, Int, registerEnumType } from '@nestjs/graphql';
import { SortOrder } from '@quest-app/api-data-access-prisma/gql';

/**
 * Public GraphQL DTO for Quests CRUD.
 *
 * Important:
 * - This is NOT Prisma-generated `QuestCreateInput/QuestUpdateInput/QuestWhereInput`.
 * - Keep the contract small and safe.
 */

export enum QuestOrderField {
  Title = 'Title',
  CreatedAt = 'CreatedAt',
}

registerEnumType(QuestOrderField, {
  name: 'QuestOrderField',
});

@InputType('QuestOrderByInput')
export class QuestOrderByInputPublic {
  @Field(() => QuestOrderField)
  field!: QuestOrderField;

  @Field(() => SortOrder, { defaultValue: SortOrder.asc })
  direction: SortOrder = SortOrder.asc;
}

@InputType('QuestFilterInput')
export class QuestFilterInputPublic {
  @Field(() => String, { nullable: true })
  titleContains?: string;

  /**
   * ADMIN only. Ignored for USER.
   */
  @Field(() => Boolean, { nullable: true })
  isDraft?: boolean;

  /**
   * ADMIN only. Ignored for USER.
   */
  @Field(() => ID, { nullable: true })
  authorId?: string;
}

@InputType('QuestListArgs')
export class QuestListArgsPublic {
  @Field(() => Int, { nullable: true })
  skip?: number;

  @Field(() => Int, { nullable: true })
  take?: number;

  @Field(() => QuestFilterInputPublic, { nullable: true })
  filter?: QuestFilterInputPublic;

  @Field(() => [QuestOrderByInputPublic], { nullable: true })
  orderBy?: QuestOrderByInputPublic[];
}

@InputType('QuestCreateInput')
export class QuestCreateInputPublic {
  @Field(() => String)
  title!: string;

  @Field(() => String)
  description!: string;
}

@InputType('QuestUpdateInput')
export class QuestUpdateInputPublic {
  @Field(() => String, { nullable: true })
  title?: string;

  @Field(() => String, { nullable: true })
  description?: string;

  /**
   * Publish control (draft/public) — ADMIN only (enforced by RBAC on resolver).
   */
  @Field(() => Boolean, { nullable: true })
  isDraft?: boolean;
}
