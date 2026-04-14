import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';
import { Type } from 'class-transformer';
import { UserCreateWithoutResultsInput } from './user-create-without-results.input';

@InputType()
export class UserCreateOrConnectWithoutResultsInput {

    @Field(() => UserWhereUniqueInput, {nullable:false})
    @Type(() => UserWhereUniqueInput)
    where!: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;

    @Field(() => UserCreateWithoutResultsInput, {nullable:false})
    @Type(() => UserCreateWithoutResultsInput)
    create!: UserCreateWithoutResultsInput;
}
