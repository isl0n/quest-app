import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { UserCreateNestedOneWithoutResultsInput } from '../user/user-create-nested-one-without-results.input';
import { QuestCreateNestedOneWithoutResultsInput } from '../quest/quest-create-nested-one-without-results.input';

@InputType()
export class QuestResultCreateInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => Int, {nullable:false})
    score!: number;

    @Field(() => Date, {nullable:true})
    completedAt?: Date | string;

    @Field(() => UserCreateNestedOneWithoutResultsInput, {nullable:false})
    user!: UserCreateNestedOneWithoutResultsInput;

    @Field(() => QuestCreateNestedOneWithoutResultsInput, {nullable:false})
    quest!: QuestCreateNestedOneWithoutResultsInput;
}
