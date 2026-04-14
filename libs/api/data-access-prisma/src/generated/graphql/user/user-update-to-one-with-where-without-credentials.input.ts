import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserWhereInput } from './user-where.input';
import { Type } from 'class-transformer';
import { UserUpdateWithoutCredentialsInput } from './user-update-without-credentials.input';

@InputType()
export class UserUpdateToOneWithWhereWithoutCredentialsInput {

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    where?: UserWhereInput;

    @Field(() => UserUpdateWithoutCredentialsInput, {nullable:false})
    @Type(() => UserUpdateWithoutCredentialsInput)
    data!: UserUpdateWithoutCredentialsInput;
}
