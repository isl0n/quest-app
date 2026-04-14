import { Field, ID, InputType, Int, registerEnumType } from '@nestjs/graphql';
import { SortOrder } from '@quest-app/api-data-access-prisma/gql';

/**
 * Публичные GraphQL DTO для CRUD ответов.
 *
 * Важно:
 * - это НЕ Prisma `AnswerCreateInput/AnswerUpdateInput/AnswerWhereInput`.
 * - используем узкий контракт (без nested writes и без «всего Prisma»).
 */

export enum AnswerOrderField {
  QuestionId = 'QuestionId',
  Text = 'Text',
  IsCorrect = 'IsCorrect',
}

registerEnumType(AnswerOrderField, {
  name: 'AnswerOrderField',
});

@InputType('AnswerOrderByInput')
export class AnswerOrderByInputDto {
  @Field(() => AnswerOrderField)
  field!: AnswerOrderField;

  @Field(() => SortOrder, { defaultValue: SortOrder.asc })
  direction: SortOrder = SortOrder.asc;
}

@InputType('AnswerFilterInput')
export class AnswerFilterInputDto {
  @Field(() => ID, { nullable: true })
  questionId?: string;

  @Field(() => [ID], { nullable: true })
  questionIdIn?: string[];

  @Field(() => String, { nullable: true })
  textContains?: string;

  @Field(() => Boolean, { nullable: true })
  isCorrect?: boolean;
}

@InputType('AnswerListArgs')
export class AnswerListArgs {
  @Field(() => Int, { nullable: true })
  skip?: number;

  @Field(() => Int, { nullable: true })
  take?: number;

  @Field(() => AnswerFilterInputDto, { nullable: true })
  filter?: AnswerFilterInputDto;

  @Field(() => [AnswerOrderByInputDto], { nullable: true })
  orderBy?: AnswerOrderByInputDto[];
}

@InputType('AnswerCreateInput')
export class AnswerCreateInputDto {
  @Field(() => ID)
  questionId!: string;

  @Field(() => String)
  text!: string;

  @Field(() => Boolean, { nullable: true })
  isCorrect?: boolean;
}

@InputType('AnswerUpdateInput')
export class AnswerUpdateInputDto {
  @Field(() => String, { nullable: true })
  text?: string;

  @Field(() => Boolean, { nullable: true })
  isCorrect?: boolean;
}
