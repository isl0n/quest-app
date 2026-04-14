import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { QuestCreateNestedOneWithoutQuestionsInput } from '../quest/quest-create-nested-one-without-questions.input';

@InputType()
export class QuestionCreateWithoutAnswersInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => String, {nullable:false})
    text!: string;

    @Field(() => Int, {nullable:false})
    order!: number;

    @Field(() => QuestCreateNestedOneWithoutQuestionsInput, {nullable:false})
    quest!: QuestCreateNestedOneWithoutQuestionsInput;
}
