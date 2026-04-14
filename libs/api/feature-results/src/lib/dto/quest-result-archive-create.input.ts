import { Field, ID, InputType } from '@nestjs/graphql';

@InputType('QuestResultArchiveCreateInput')
export class QuestResultArchiveCreateInput {
  @Field(() => ID)
  questResultId!: string;

  @Field(() => String, { nullable: true })
  reason?: string;
}
