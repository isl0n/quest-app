import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { UserCreateNestedOneWithoutResultsInput } from '../user/user-create-nested-one-without-results.input';

@InputType()
export class QuestResultCreateWithoutQuestInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => Int, {nullable:false})
    score!: number;

    @Field(() => Date, {nullable:true})
    completedAt?: Date | string;

    @Field(() => UserCreateNestedOneWithoutResultsInput, {nullable:false})
    user!: UserCreateNestedOneWithoutResultsInput;
}
