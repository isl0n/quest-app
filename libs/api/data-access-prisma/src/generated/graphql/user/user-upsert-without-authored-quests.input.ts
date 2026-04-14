import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserUpdateWithoutAuthoredQuestsInput } from './user-update-without-authored-quests.input';
import { Type } from 'class-transformer';
import { UserCreateWithoutAuthoredQuestsInput } from './user-create-without-authored-quests.input';
import { UserWhereInput } from './user-where.input';

@InputType()
export class UserUpsertWithoutAuthoredQuestsInput {

    @Field(() => UserUpdateWithoutAuthoredQuestsInput, {nullable:false})
    @Type(() => UserUpdateWithoutAuthoredQuestsInput)
    update!: UserUpdateWithoutAuthoredQuestsInput;

    @Field(() => UserCreateWithoutAuthoredQuestsInput, {nullable:false})
    @Type(() => UserCreateWithoutAuthoredQuestsInput)
    create!: UserCreateWithoutAuthoredQuestsInput;

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    where?: UserWhereInput;
}
