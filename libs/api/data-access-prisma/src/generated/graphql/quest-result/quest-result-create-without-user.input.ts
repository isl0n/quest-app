import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { QuestCreateNestedOneWithoutResultsInput } from '../quest/quest-create-nested-one-without-results.input';

@InputType()
export class QuestResultCreateWithoutUserInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => Int, {nullable:false})
    score!: number;

    @Field(() => Date, {nullable:true})
    completedAt?: Date | string;

    @Field(() => QuestCreateNestedOneWithoutResultsInput, {nullable:false})
    quest!: QuestCreateNestedOneWithoutResultsInput;
}
