import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { AnswerCreateNestedManyWithoutQuestionInput } from '../answer/answer-create-nested-many-without-question.input';

@InputType()
export class QuestionCreateWithoutQuestInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => String, {nullable:false})
    text!: string;

    @Field(() => Int, {nullable:false})
    order!: number;

    @Field(() => AnswerCreateNestedManyWithoutQuestionInput, {nullable:true})
    answers?: AnswerCreateNestedManyWithoutQuestionInput;
}
