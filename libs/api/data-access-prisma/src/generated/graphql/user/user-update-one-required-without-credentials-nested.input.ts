import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCreateWithoutCredentialsInput } from './user-create-without-credentials.input';
import { Type } from 'class-transformer';
import { UserCreateOrConnectWithoutCredentialsInput } from './user-create-or-connect-without-credentials.input';
import { UserUpsertWithoutCredentialsInput } from './user-upsert-without-credentials.input';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';
import { UserUpdateToOneWithWhereWithoutCredentialsInput } from './user-update-to-one-with-where-without-credentials.input';

@InputType()
export class UserUpdateOneRequiredWithoutCredentialsNestedInput {

    @Field(() => UserCreateWithoutCredentialsInput, {nullable:true})
    @Type(() => UserCreateWithoutCredentialsInput)
    create?: UserCreateWithoutCredentialsInput;

    @Field(() => UserCreateOrConnectWithoutCredentialsInput, {nullable:true})
    @Type(() => UserCreateOrConnectWithoutCredentialsInput)
    connectOrCreate?: UserCreateOrConnectWithoutCredentialsInput;

    @Field(() => UserUpsertWithoutCredentialsInput, {nullable:true})
    @Type(() => UserUpsertWithoutCredentialsInput)
    upsert?: UserUpsertWithoutCredentialsInput;

    @Field(() => UserWhereUniqueInput, {nullable:true})
    @Type(() => UserWhereUniqueInput)
    connect?: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;

    @Field(() => UserUpdateToOneWithWhereWithoutCredentialsInput, {nullable:true})
    @Type(() => UserUpdateToOneWithWhereWithoutCredentialsInput)
    update?: UserUpdateToOneWithWhereWithoutCredentialsInput;
}
