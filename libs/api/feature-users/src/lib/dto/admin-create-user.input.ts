import { Field, InputType } from '@nestjs/graphql';
import { Role } from '@quest-app/api-data-access-prisma/gql';

@InputType()
export class AdminCreateUserInput {
  @Field(() => String)
  email!: string;

  @Field(() => String)
  userName!: string;

  @Field(() => String)
  password!: string;

  @Field(() => Role, { nullable: true })
  role?: Role;
}
