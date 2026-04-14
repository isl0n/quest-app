import { Field, ID, InputType } from '@nestjs/graphql';

@InputType()
export class AdminResetPasswordInput {
  @Field(() => ID)
  userId!: string;

  @Field(() => String)
  newPassword!: string;
}
