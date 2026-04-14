import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { EnumRoleFieldUpdateOperationsInput } from '../prisma/enum-role-field-update-operations.input';
import { UserCredentialsUncheckedUpdateOneWithoutUserNestedInput } from '../user-credentials/user-credentials-unchecked-update-one-without-user-nested.input';
import { QuestUncheckedUpdateManyWithoutAuthorNestedInput } from '../quest/quest-unchecked-update-many-without-author-nested.input';
import { QuestResultUncheckedUpdateManyWithoutUserNestedInput } from '../quest-result/quest-result-unchecked-update-many-without-user-nested.input';
import { QuestResultArchiveUncheckedUpdateManyWithoutUserNestedInput } from '../quest-result-archive/quest-result-archive-unchecked-update-many-without-user-nested.input';
import { QuestResultArchiveUncheckedUpdateManyWithoutArchivedByNestedInput } from '../quest-result-archive/quest-result-archive-unchecked-update-many-without-archived-by-nested.input';

@InputType()
export class UserUncheckedUpdateInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    email?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    userName?: StringFieldUpdateOperationsInput;

    @Field(() => EnumRoleFieldUpdateOperationsInput, {nullable:true})
    role?: EnumRoleFieldUpdateOperationsInput;

    @Field(() => UserCredentialsUncheckedUpdateOneWithoutUserNestedInput, {nullable:true})
    credentials?: UserCredentialsUncheckedUpdateOneWithoutUserNestedInput;

    @Field(() => QuestUncheckedUpdateManyWithoutAuthorNestedInput, {nullable:true})
    authoredQuests?: QuestUncheckedUpdateManyWithoutAuthorNestedInput;

    @Field(() => QuestResultUncheckedUpdateManyWithoutUserNestedInput, {nullable:true})
    results?: QuestResultUncheckedUpdateManyWithoutUserNestedInput;

    @Field(() => QuestResultArchiveUncheckedUpdateManyWithoutUserNestedInput, {nullable:true})
    resultArchive?: QuestResultArchiveUncheckedUpdateManyWithoutUserNestedInput;

    @Field(() => QuestResultArchiveUncheckedUpdateManyWithoutArchivedByNestedInput, {nullable:true})
    archivedResults?: QuestResultArchiveUncheckedUpdateManyWithoutArchivedByNestedInput;
}
