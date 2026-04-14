import { Field, Int, ObjectType } from '@nestjs/graphql';
import { User } from '@quest-app/api-data-access-prisma/gql';

@ObjectType('UserPage')
export class UserPageDto {
  @Field(() => [User])
  items!: User[];

  @Field(() => Int)
  totalCount!: number;
}
