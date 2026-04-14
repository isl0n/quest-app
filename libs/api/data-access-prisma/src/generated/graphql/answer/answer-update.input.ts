import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { BoolFieldUpdateOperationsInput } from '../prisma/bool-field-update-operations.input';
import { QuestionUpdateOneRequiredWithoutAnswersNestedInput } from '../question/question-update-one-required-without-answers-nested.input';

@InputType()
export class AnswerUpdateInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    text?: StringFieldUpdateOperationsInput;

    @Field(() => BoolFieldUpdateOperationsInput, {nullable:true})
    isCorrect?: BoolFieldUpdateOperationsInput;

    @Field(() => QuestionUpdateOneRequiredWithoutAnswersNestedInput, {nullable:true})
    question?: QuestionUpdateOneRequiredWithoutAnswersNestedInput;
}
