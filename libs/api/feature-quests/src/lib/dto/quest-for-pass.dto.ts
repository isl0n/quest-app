import { Field, ID, ObjectType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';

@ObjectType()
export class QuestForPassAnswerDto {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  questionId!: string;

  @Field(() => String)
  text!: string;
}

@ObjectType()
export class QuestForPassQuestionDto {
  @Field(() => ID)
  id!: string;

  @Field(() => ID)
  questId!: string;

  @Field(() => String)
  text!: string;

  @Field(() => Int)
  order!: number;

  @Field(() => Boolean)
  multiCorrect!: boolean;

  @Field(() => [QuestForPassAnswerDto])
  answers!: QuestForPassAnswerDto[];
}

@ObjectType()
export class QuestForPassDto {
  @Field(() => ID)
  id!: string;

  @Field(() => String)
  title!: string;

  @Field(() => String)
  description!: string;

  @Field(() => [QuestForPassQuestionDto])
  questions!: QuestForPassQuestionDto[];
}
