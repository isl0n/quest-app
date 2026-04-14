import { Field, ID, InputType, Int, registerEnumType } from '@nestjs/graphql';
import { SortOrder } from '@quest-app/api-data-access-prisma/gql';

/**
 * Публичные GraphQL DTO для CRUD вопросов.
 *
 * Важно:
 * - это НЕ Prisma `QuestionCreateInput/QuestionUpdateInput/QuestionWhereInput`.
 * - используем узкий контракт (без nested writes и без «всего Prisma»).
 */

export enum QuestionOrderField {
  QuestId = 'QuestId',
  Order = 'Order',
  Text = 'Text',
}

registerEnumType(QuestionOrderField, {
  name: 'QuestionOrderField',
});

@InputType('QuestionOrderByInput')
export class QuestionOrderByInputDto {
  @Field(() => QuestionOrderField)
  field!: QuestionOrderField;

  @Field(() => SortOrder, { defaultValue: SortOrder.asc })
  direction: SortOrder = SortOrder.asc;
}

@InputType('QuestionFilterInput')
export class QuestionFilterInputDto {
  @Field(() => ID, { nullable: true })
  questId?: string;

  @Field(() => String, { nullable: true })
  textContains?: string;

  @Field(() => Int, { nullable: true })
  order?: number;
}

@InputType('QuestionListArgs')
export class QuestionListArgs {
  @Field(() => Int, { nullable: true })
  skip?: number;

  @Field(() => Int, { nullable: true })
  take?: number;

  @Field(() => QuestionFilterInputDto, { nullable: true })
  filter?: QuestionFilterInputDto;

  @Field(() => [QuestionOrderByInputDto], { nullable: true })
  orderBy?: QuestionOrderByInputDto[];
}

@InputType('QuestionCreateInput')
export class QuestionCreateInputDto {
  @Field(() => ID)
  questId!: string;

  @Field(() => String)
  text!: string;

  @Field(() => Int)
  order!: number;
}

@InputType('QuestionUpdateInput')
export class QuestionUpdateInputDto {
  @Field(() => String, { nullable: true })
  text?: string;

  @Field(() => Int, { nullable: true })
  order?: number;
}
