import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserUpdateWithoutCredentialsInput } from './user-update-without-credentials.input';
import { Type } from 'class-transformer';
import { UserCreateWithoutCredentialsInput } from './user-create-without-credentials.input';
import { UserWhereInput } from './user-where.input';

@InputType()
export class UserUpsertWithoutCredentialsInput {

    @Field(() => UserUpdateWithoutCredentialsInput, {nullable:false})
    @Type(() => UserUpdateWithoutCredentialsInput)
    update!: UserUpdateWithoutCredentialsInput;

    @Field(() => UserCreateWithoutCredentialsInput, {nullable:false})
    @Type(() => UserCreateWithoutCredentialsInput)
    create!: UserCreateWithoutCredentialsInput;

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    where?: UserWhereInput;
}
