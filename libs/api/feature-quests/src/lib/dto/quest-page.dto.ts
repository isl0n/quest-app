import { Field, Int, ObjectType } from '@nestjs/graphql';
import { Quest } from '@quest-app/api-data-access-prisma/gql';

@ObjectType('QuestPage')
export class QuestPageDto {
  @Field(() => [Quest])
  items!: Quest[];

  @Field(() => Int)
  totalCount!: number;
}
