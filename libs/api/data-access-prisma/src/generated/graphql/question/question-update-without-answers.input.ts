import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { IntFieldUpdateOperationsInput } from '../prisma/int-field-update-operations.input';
import { QuestUpdateOneRequiredWithoutQuestionsNestedInput } from '../quest/quest-update-one-required-without-questions-nested.input';

@InputType()
export class QuestionUpdateWithoutAnswersInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    text?: StringFieldUpdateOperationsInput;

    @Field(() => IntFieldUpdateOperationsInput, {nullable:true})
    order?: IntFieldUpdateOperationsInput;

    @Field(() => QuestUpdateOneRequiredWithoutQuestionsNestedInput, {nullable:true})
    quest?: QuestUpdateOneRequiredWithoutQuestionsNestedInput;
}
