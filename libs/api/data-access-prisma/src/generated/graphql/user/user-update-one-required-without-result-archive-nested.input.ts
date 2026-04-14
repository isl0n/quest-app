import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCreateWithoutResultArchiveInput } from './user-create-without-result-archive.input';
import { Type } from 'class-transformer';
import { UserCreateOrConnectWithoutResultArchiveInput } from './user-create-or-connect-without-result-archive.input';
import { UserUpsertWithoutResultArchiveInput } from './user-upsert-without-result-archive.input';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';
import { UserUpdateToOneWithWhereWithoutResultArchiveInput } from './user-update-to-one-with-where-without-result-archive.input';

@InputType()
export class UserUpdateOneRequiredWithoutResultArchiveNestedInput {

    @Field(() => UserCreateWithoutResultArchiveInput, {nullable:true})
    @Type(() => UserCreateWithoutResultArchiveInput)
    create?: UserCreateWithoutResultArchiveInput;

    @Field(() => UserCreateOrConnectWithoutResultArchiveInput, {nullable:true})
    @Type(() => UserCreateOrConnectWithoutResultArchiveInput)
    connectOrCreate?: UserCreateOrConnectWithoutResultArchiveInput;

    @Field(() => UserUpsertWithoutResultArchiveInput, {nullable:true})
    @Type(() => UserUpsertWithoutResultArchiveInput)
    upsert?: UserUpsertWithoutResultArchiveInput;

    @Field(() => UserWhereUniqueInput, {nullable:true})
    @Type(() => UserWhereUniqueInput)
    connect?: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;

    @Field(() => UserUpdateToOneWithWhereWithoutResultArchiveInput, {nullable:true})
    @Type(() => UserUpdateToOneWithWhereWithoutResultArchiveInput)
    update?: UserUpdateToOneWithWhereWithoutResultArchiveInput;
}
