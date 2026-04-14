import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCreateNestedOneWithoutCredentialsInput } from '../user/user-create-nested-one-without-credentials.input';

@InputType()
export class UserCredentialsCreateInput {

    @Field(() => String, {nullable:false})
    passwordHash!: string;

    @Field(() => UserCreateNestedOneWithoutCredentialsInput, {nullable:false})
    user!: UserCreateNestedOneWithoutCredentialsInput;
}
