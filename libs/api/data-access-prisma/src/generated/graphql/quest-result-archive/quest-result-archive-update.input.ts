import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { IntFieldUpdateOperationsInput } from '../prisma/int-field-update-operations.input';
import { DateTimeFieldUpdateOperationsInput } from '../prisma/date-time-field-update-operations.input';
import { NullableStringFieldUpdateOperationsInput } from '../prisma/nullable-string-field-update-operations.input';
import { UserUpdateOneRequiredWithoutResultArchiveNestedInput } from '../user/user-update-one-required-without-result-archive-nested.input';
import { QuestUpdateOneRequiredWithoutResultArchiveNestedInput } from '../quest/quest-update-one-required-without-result-archive-nested.input';
import { UserUpdateOneWithoutArchivedResultsNestedInput } from '../user/user-update-one-without-archived-results-nested.input';

@InputType()
export class QuestResultArchiveUpdateInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => IntFieldUpdateOperationsInput, {nullable:true})
    score?: IntFieldUpdateOperationsInput;

    @Field(() => DateTimeFieldUpdateOperationsInput, {nullable:true})
    completedAt?: DateTimeFieldUpdateOperationsInput;

    @Field(() => DateTimeFieldUpdateOperationsInput, {nullable:true})
    archivedAt?: DateTimeFieldUpdateOperationsInput;

    @Field(() => NullableStringFieldUpdateOperationsInput, {nullable:true})
    reason?: NullableStringFieldUpdateOperationsInput;

    @Field(() => UserUpdateOneRequiredWithoutResultArchiveNestedInput, {nullable:true})
    user?: UserUpdateOneRequiredWithoutResultArchiveNestedInput;

    @Field(() => QuestUpdateOneRequiredWithoutResultArchiveNestedInput, {nullable:true})
    quest?: QuestUpdateOneRequiredWithoutResultArchiveNestedInput;

    @Field(() => UserUpdateOneWithoutArchivedResultsNestedInput, {nullable:true})
    archivedBy?: UserUpdateOneWithoutArchivedResultsNestedInput;
}
