import { Field, Int, ObjectType } from '@nestjs/graphql';
import { QuestResult } from '@quest-app/api-data-access-prisma/gql';

@ObjectType('QuestResultPage')
export class QuestResultPageDto {
  @Field(() => [QuestResult])
  items!: QuestResult[];

  @Field(() => Int)
  totalCount!: number;
}
