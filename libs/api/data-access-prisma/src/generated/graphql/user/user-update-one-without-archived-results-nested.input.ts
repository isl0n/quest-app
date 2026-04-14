import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCreateWithoutArchivedResultsInput } from './user-create-without-archived-results.input';
import { Type } from 'class-transformer';
import { UserCreateOrConnectWithoutArchivedResultsInput } from './user-create-or-connect-without-archived-results.input';
import { UserUpsertWithoutArchivedResultsInput } from './user-upsert-without-archived-results.input';
import { UserWhereInput } from './user-where.input';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';
import { UserUpdateToOneWithWhereWithoutArchivedResultsInput } from './user-update-to-one-with-where-without-archived-results.input';

@InputType()
export class UserUpdateOneWithoutArchivedResultsNestedInput {

    @Field(() => UserCreateWithoutArchivedResultsInput, {nullable:true})
    @Type(() => UserCreateWithoutArchivedResultsInput)
    create?: UserCreateWithoutArchivedResultsInput;

    @Field(() => UserCreateOrConnectWithoutArchivedResultsInput, {nullable:true})
    @Type(() => UserCreateOrConnectWithoutArchivedResultsInput)
    connectOrCreate?: UserCreateOrConnectWithoutArchivedResultsInput;

    @Field(() => UserUpsertWithoutArchivedResultsInput, {nullable:true})
    @Type(() => UserUpsertWithoutArchivedResultsInput)
    upsert?: UserUpsertWithoutArchivedResultsInput;

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    disconnect?: UserWhereInput;

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    delete?: UserWhereInput;

    @Field(() => UserWhereUniqueInput, {nullable:true})
    @Type(() => UserWhereUniqueInput)
    connect?: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;

    @Field(() => UserUpdateToOneWithWhereWithoutArchivedResultsInput, {nullable:true})
    @Type(() => UserUpdateToOneWithWhereWithoutArchivedResultsInput)
    update?: UserUpdateToOneWithWhereWithoutArchivedResultsInput;
}
