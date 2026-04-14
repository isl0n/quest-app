import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCreateWithoutAuthoredQuestsInput } from './user-create-without-authored-quests.input';
import { Type } from 'class-transformer';
import { UserCreateOrConnectWithoutAuthoredQuestsInput } from './user-create-or-connect-without-authored-quests.input';
import { UserUpsertWithoutAuthoredQuestsInput } from './user-upsert-without-authored-quests.input';
import { Prisma } from '../../prisma/client';
import { UserWhereUniqueInput } from './user-where-unique.input';
import { UserUpdateToOneWithWhereWithoutAuthoredQuestsInput } from './user-update-to-one-with-where-without-authored-quests.input';

@InputType()
export class UserUpdateOneRequiredWithoutAuthoredQuestsNestedInput {

    @Field(() => UserCreateWithoutAuthoredQuestsInput, {nullable:true})
    @Type(() => UserCreateWithoutAuthoredQuestsInput)
    create?: UserCreateWithoutAuthoredQuestsInput;

    @Field(() => UserCreateOrConnectWithoutAuthoredQuestsInput, {nullable:true})
    @Type(() => UserCreateOrConnectWithoutAuthoredQuestsInput)
    connectOrCreate?: UserCreateOrConnectWithoutAuthoredQuestsInput;

    @Field(() => UserUpsertWithoutAuthoredQuestsInput, {nullable:true})
    @Type(() => UserUpsertWithoutAuthoredQuestsInput)
    upsert?: UserUpsertWithoutAuthoredQuestsInput;

    @Field(() => UserWhereUniqueInput, {nullable:true})
    @Type(() => UserWhereUniqueInput)
    connect?: Prisma.AtLeast<UserWhereUniqueInput, 'id' | 'email' | 'userName'>;

    @Field(() => UserUpdateToOneWithWhereWithoutAuthoredQuestsInput, {nullable:true})
    @Type(() => UserUpdateToOneWithWhereWithoutAuthoredQuestsInput)
    update?: UserUpdateToOneWithWhereWithoutAuthoredQuestsInput;
}
