import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCreateWithoutResultsInput } from './user-create-without-results.input';
import { Type } from 'class-transformer';
import { UserCreateOrConnectWithoutResultsInput } from './user-create-or-connect-without-results.input';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';

@InputType()
export class UserCreateNestedOneWithoutResultsInput {

    @Field(() => UserCreateWithoutResultsInput, {nullable:true})
    @Type(() => UserCreateWithoutResultsInput)
    create?: UserCreateWithoutResultsInput;

    @Field(() => UserCreateOrConnectWithoutResultsInput, {nullable:true})
    @Type(() => UserCreateOrConnectWithoutResultsInput)
    connectOrCreate?: UserCreateOrConnectWithoutResultsInput;

    @Field(() => UserWhereUniqueInput, {nullable:true})
    @Type(() => UserWhereUniqueInput)
    connect?: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;
}
