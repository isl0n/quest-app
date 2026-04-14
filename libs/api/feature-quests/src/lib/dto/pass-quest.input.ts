import { Field, ID, InputType, Int, ObjectType } from '@nestjs/graphql';

@InputType()
export class PassQuestAnswerInput {
  @Field(() => ID)
  questionId!: string;

  @Field(() => ID) 
  answerId!: string;
}

@InputType()
export class PassQuestInput {
  @Field(() => ID)
  questId!: string;

  @Field(() => [PassQuestAnswerInput])
  answers!: PassQuestAnswerInput[];
}

@ObjectType()
export class PassQuestPayload {
  @Field(() => ID, { nullable: true })
  questResultId!: string | null;

  /**
   * Whether the result was persisted in DB.
   * For ADMIN passing draft quests, the result is calculated but NOT stored.
   */
  @Field(() => Boolean)
  persisted!: boolean;

  @Field(() => Int)
  score!: number;

  @Field(() => Int)
  total!: number;
}
