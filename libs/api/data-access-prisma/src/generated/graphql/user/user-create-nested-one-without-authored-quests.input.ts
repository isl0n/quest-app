import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCreateWithoutAuthoredQuestsInput } from './user-create-without-authored-quests.input';
import { Type } from 'class-transformer';
import { UserCreateOrConnectWithoutAuthoredQuestsInput } from './user-create-or-connect-without-authored-quests.input';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';

@InputType()
export class UserCreateNestedOneWithoutAuthoredQuestsInput {

    @Field(() => UserCreateWithoutAuthoredQuestsInput, {nullable:true})
    @Type(() => UserCreateWithoutAuthoredQuestsInput)
    create?: UserCreateWithoutAuthoredQuestsInput;

    @Field(() => UserCreateOrConnectWithoutAuthoredQuestsInput, {nullable:true})
    @Type(() => UserCreateOrConnectWithoutAuthoredQuestsInput)
    connectOrCreate?: UserCreateOrConnectWithoutAuthoredQuestsInput;

    @Field(() => UserWhereUniqueInput, {nullable:true})
    @Type(() => UserWhereUniqueInput)
    connect?: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;
}
