import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { DateTimeFieldUpdateOperationsInput } from '../prisma/date-time-field-update-operations.input';
import { BoolFieldUpdateOperationsInput } from '../prisma/bool-field-update-operations.input';
import { UserUpdateOneRequiredWithoutAuthoredQuestsNestedInput } from '../user/user-update-one-required-without-authored-quests-nested.input';
import { QuestionUpdateManyWithoutQuestNestedInput } from '../question/question-update-many-without-quest-nested.input';
import { QuestResultUpdateManyWithoutQuestNestedInput } from '../quest-result/quest-result-update-many-without-quest-nested.input';
import { QuestResultArchiveUpdateManyWithoutQuestNestedInput } from '../quest-result-archive/quest-result-archive-update-many-without-quest-nested.input';

@InputType()
export class QuestUpdateInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    title?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    description?: StringFieldUpdateOperationsInput;

    @Field(() => DateTimeFieldUpdateOperationsInput, {nullable:true})
    createdAt?: DateTimeFieldUpdateOperationsInput;

    @Field(() => BoolFieldUpdateOperationsInput, {nullable:true})
    isDraft?: BoolFieldUpdateOperationsInput;

    @Field(() => UserUpdateOneRequiredWithoutAuthoredQuestsNestedInput, {nullable:true})
    author?: UserUpdateOneRequiredWithoutAuthoredQuestsNestedInput;

    @Field(() => QuestionUpdateManyWithoutQuestNestedInput, {nullable:true})
    questions?: QuestionUpdateManyWithoutQuestNestedInput;

    @Field(() => QuestResultUpdateManyWithoutQuestNestedInput, {nullable:true})
    results?: QuestResultUpdateManyWithoutQuestNestedInput;

    @Field(() => QuestResultArchiveUpdateManyWithoutQuestNestedInput, {nullable:true})
    resultArchive?: QuestResultArchiveUpdateManyWithoutQuestNestedInput;
}
