import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { IntFieldUpdateOperationsInput } from '../prisma/int-field-update-operations.input';
import { QuestUpdateOneRequiredWithoutQuestionsNestedInput } from '../quest/quest-update-one-required-without-questions-nested.input';
import { AnswerUpdateManyWithoutQuestionNestedInput } from '../answer/answer-update-many-without-question-nested.input';

@InputType()
export class QuestionUpdateInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    text?: StringFieldUpdateOperationsInput;

    @Field(() => IntFieldUpdateOperationsInput, {nullable:true})
    order?: IntFieldUpdateOperationsInput;

    @Field(() => QuestUpdateOneRequiredWithoutQuestionsNestedInput, {nullable:true})
    quest?: QuestUpdateOneRequiredWithoutQuestionsNestedInput;

    @Field(() => AnswerUpdateManyWithoutQuestionNestedInput, {nullable:true})
    answers?: AnswerUpdateManyWithoutQuestionNestedInput;
}
