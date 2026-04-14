import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';
import { Type } from 'class-transformer';
import { UserCreateWithoutArchivedResultsInput } from './user-create-without-archived-results.input';

@InputType()
export class UserCreateOrConnectWithoutArchivedResultsInput {

    @Field(() => UserWhereUniqueInput, {nullable:false})
    @Type(() => UserWhereUniqueInput)
    where!: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;

    @Field(() => UserCreateWithoutArchivedResultsInput, {nullable:false})
    @Type(() => UserCreateWithoutArchivedResultsInput)
    create!: UserCreateWithoutArchivedResultsInput;
}
