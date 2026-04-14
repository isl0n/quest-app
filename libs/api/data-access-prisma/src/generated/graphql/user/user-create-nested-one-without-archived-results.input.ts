import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCreateWithoutArchivedResultsInput } from './user-create-without-archived-results.input';
import { Type } from 'class-transformer';
import { UserCreateOrConnectWithoutArchivedResultsInput } from './user-create-or-connect-without-archived-results.input';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';

@InputType()
export class UserCreateNestedOneWithoutArchivedResultsInput {

    @Field(() => UserCreateWithoutArchivedResultsInput, {nullable:true})
    @Type(() => UserCreateWithoutArchivedResultsInput)
    create?: UserCreateWithoutArchivedResultsInput;

    @Field(() => UserCreateOrConnectWithoutArchivedResultsInput, {nullable:true})
    @Type(() => UserCreateOrConnectWithoutArchivedResultsInput)
    connectOrCreate?: UserCreateOrConnectWithoutArchivedResultsInput;

    @Field(() => UserWhereUniqueInput, {nullable:true})
    @Type(() => UserWhereUniqueInput)
    connect?: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;
}
