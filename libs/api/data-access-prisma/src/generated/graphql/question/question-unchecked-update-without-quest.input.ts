import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { IntFieldUpdateOperationsInput } from '../prisma/int-field-update-operations.input';
import { AnswerUncheckedUpdateManyWithoutQuestionNestedInput } from '../answer/answer-unchecked-update-many-without-question-nested.input';

@InputType()
export class QuestionUncheckedUpdateWithoutQuestInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    text?: StringFieldUpdateOperationsInput;

    @Field(() => IntFieldUpdateOperationsInput, {nullable:true})
    order?: IntFieldUpdateOperationsInput;

    @Field(() => AnswerUncheckedUpdateManyWithoutQuestionNestedInput, {nullable:true})
    answers?: AnswerUncheckedUpdateManyWithoutQuestionNestedInput;
}
