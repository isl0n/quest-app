import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { IntFieldUpdateOperationsInput } from '../prisma/int-field-update-operations.input';
import { DateTimeFieldUpdateOperationsInput } from '../prisma/date-time-field-update-operations.input';
import { UserUpdateOneRequiredWithoutResultsNestedInput } from '../user/user-update-one-required-without-results-nested.input';
import { QuestUpdateOneRequiredWithoutResultsNestedInput } from '../quest/quest-update-one-required-without-results-nested.input';

@InputType()
export class QuestResultUpdateInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => IntFieldUpdateOperationsInput, {nullable:true})
    score?: IntFieldUpdateOperationsInput;

    @Field(() => DateTimeFieldUpdateOperationsInput, {nullable:true})
    completedAt?: DateTimeFieldUpdateOperationsInput;

    @Field(() => UserUpdateOneRequiredWithoutResultsNestedInput, {nullable:true})
    user?: UserUpdateOneRequiredWithoutResultsNestedInput;

    @Field(() => QuestUpdateOneRequiredWithoutResultsNestedInput, {nullable:true})
    quest?: QuestUpdateOneRequiredWithoutResultsNestedInput;
}
