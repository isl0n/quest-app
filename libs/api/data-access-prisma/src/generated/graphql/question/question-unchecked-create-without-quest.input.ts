import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { AnswerUncheckedCreateNestedManyWithoutQuestionInput } from '../answer/answer-unchecked-create-nested-many-without-question.input';

@InputType()
export class QuestionUncheckedCreateWithoutQuestInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => String, {nullable:false})
    text!: string;

    @Field(() => Int, {nullable:false})
    order!: number;

    @Field(() => AnswerUncheckedCreateNestedManyWithoutQuestionInput, {nullable:true})
    answers?: AnswerUncheckedCreateNestedManyWithoutQuestionInput;
}
