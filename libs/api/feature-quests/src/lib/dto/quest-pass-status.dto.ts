import { Field, ID, ObjectType, registerEnumType } from '@nestjs/graphql';

export enum QuestPassAvailabilityStatus {
  AVAILABLE = 'AVAILABLE',
  ALREADY_COMPLETED = 'ALREADY_COMPLETED',
  DRAFT_ADMIN_PREVIEW = 'DRAFT_ADMIN_PREVIEW'
}

registerEnumType(QuestPassAvailabilityStatus, {
  name: 'QuestPassAvailabilityStatus'
});

@ObjectType()
export class QuestPassStatusDto {
  @Field(() => ID)
  questId!: string;

  @Field(() => Boolean)
  canStart!: boolean;

  @Field(() => QuestPassAvailabilityStatus)
  status!: QuestPassAvailabilityStatus;

  @Field(() => Boolean)
  persistedOnComplete!: boolean;

  @Field(() => ID, { nullable: true })
  existingResultId!: string | null;
}
