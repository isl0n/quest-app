import { Field, ID, InputType } from '@nestjs/graphql';
import { Role } from '@quest-app/api-data-access-prisma/gql';

@InputType()
export class AdminUpdateUserInput {
  @Field(() => ID)
  id!: string;

  @Field(() => String, { nullable: true })
  email?: string;

  @Field(() => String, { nullable: true })
  userName?: string;

  @Field(() => Role, { nullable: true })
  role?: Role;
}
