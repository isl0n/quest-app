import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { DateTimeFieldUpdateOperationsInput } from '../prisma/date-time-field-update-operations.input';
import { BoolFieldUpdateOperationsInput } from '../prisma/bool-field-update-operations.input';
import { QuestionUncheckedUpdateManyWithoutQuestNestedInput } from '../question/question-unchecked-update-many-without-quest-nested.input';
import { QuestResultUncheckedUpdateManyWithoutQuestNestedInput } from '../quest-result/quest-result-unchecked-update-many-without-quest-nested.input';
import { QuestResultArchiveUncheckedUpdateManyWithoutQuestNestedInput } from '../quest-result-archive/quest-result-archive-unchecked-update-many-without-quest-nested.input';

@InputType()
export class QuestUncheckedUpdateInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    title?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    description?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    authorId?: StringFieldUpdateOperationsInput;

    @Field(() => DateTimeFieldUpdateOperationsInput, {nullable:true})
    createdAt?: DateTimeFieldUpdateOperationsInput;

    @Field(() => BoolFieldUpdateOperationsInput, {nullable:true})
    isDraft?: BoolFieldUpdateOperationsInput;

    @Field(() => QuestionUncheckedUpdateManyWithoutQuestNestedInput, {nullable:true})
    questions?: QuestionUncheckedUpdateManyWithoutQuestNestedInput;

    @Field(() => QuestResultUncheckedUpdateManyWithoutQuestNestedInput, {nullable:true})
    results?: QuestResultUncheckedUpdateManyWithoutQuestNestedInput;

    @Field(() => QuestResultArchiveUncheckedUpdateManyWithoutQuestNestedInput, {nullable:true})
    resultArchive?: QuestResultArchiveUncheckedUpdateManyWithoutQuestNestedInput;
}
