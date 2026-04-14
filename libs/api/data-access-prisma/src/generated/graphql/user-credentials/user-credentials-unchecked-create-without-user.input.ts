import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';

@InputType()
export class UserCredentialsUncheckedCreateWithoutUserInput {

    @Field(() => String, {nullable:false})
    passwordHash!: string;
}
