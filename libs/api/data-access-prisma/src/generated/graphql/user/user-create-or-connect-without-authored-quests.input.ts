import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';
import { Type } from 'class-transformer';
import { UserCreateWithoutAuthoredQuestsInput } from './user-create-without-authored-quests.input';

@InputType()
export class UserCreateOrConnectWithoutAuthoredQuestsInput {

    @Field(() => UserWhereUniqueInput, {nullable:false})
    @Type(() => UserWhereUniqueInput)
    where!: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;

    @Field(() => UserCreateWithoutAuthoredQuestsInput, {nullable:false})
    @Type(() => UserCreateWithoutAuthoredQuestsInput)
    create!: UserCreateWithoutAuthoredQuestsInput;
}
