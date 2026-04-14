import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserWhereInput } from './user-where.input';
import { Type } from 'class-transformer';
import { UserUpdateWithoutAuthoredQuestsInput } from './user-update-without-authored-quests.input';

@InputType()
export class UserUpdateToOneWithWhereWithoutAuthoredQuestsInput {

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    where?: UserWhereInput;

    @Field(() => UserUpdateWithoutAuthoredQuestsInput, {nullable:false})
    @Type(() => UserUpdateWithoutAuthoredQuestsInput)
    data!: UserUpdateWithoutAuthoredQuestsInput;
}
