import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { IntFieldUpdateOperationsInput } from '../prisma/int-field-update-operations.input';
import { AnswerUpdateManyWithoutQuestionNestedInput } from '../answer/answer-update-many-without-question-nested.input';

@InputType()
export class QuestionUpdateWithoutQuestInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    text?: StringFieldUpdateOperationsInput;

    @Field(() => IntFieldUpdateOperationsInput, {nullable:true})
    order?: IntFieldUpdateOperationsInput;

    @Field(() => AnswerUpdateManyWithoutQuestionNestedInput, {nullable:true})
    answers?: AnswerUpdateManyWithoutQuestionNestedInput;
}
