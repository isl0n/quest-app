import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFieldUpdateOperationsInput } from '../prisma/string-field-update-operations.input';
import { EnumRoleFieldUpdateOperationsInput } from '../prisma/enum-role-field-update-operations.input';
import { UserCredentialsUpdateOneWithoutUserNestedInput } from '../user-credentials/user-credentials-update-one-without-user-nested.input';
import { QuestUpdateManyWithoutAuthorNestedInput } from '../quest/quest-update-many-without-author-nested.input';
import { QuestResultUpdateManyWithoutUserNestedInput } from '../quest-result/quest-result-update-many-without-user-nested.input';
import { QuestResultArchiveUpdateManyWithoutUserNestedInput } from '../quest-result-archive/quest-result-archive-update-many-without-user-nested.input';
import { QuestResultArchiveUpdateManyWithoutArchivedByNestedInput } from '../quest-result-archive/quest-result-archive-update-many-without-archived-by-nested.input';

@InputType()
export class UserUpdateInput {

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    id?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    email?: StringFieldUpdateOperationsInput;

    @Field(() => StringFieldUpdateOperationsInput, {nullable:true})
    userName?: StringFieldUpdateOperationsInput;

    @Field(() => EnumRoleFieldUpdateOperationsInput, {nullable:true})
    role?: EnumRoleFieldUpdateOperationsInput;

    @Field(() => UserCredentialsUpdateOneWithoutUserNestedInput, {nullable:true})
    credentials?: UserCredentialsUpdateOneWithoutUserNestedInput;

    @Field(() => QuestUpdateManyWithoutAuthorNestedInput, {nullable:true})
    authoredQuests?: QuestUpdateManyWithoutAuthorNestedInput;

    @Field(() => QuestResultUpdateManyWithoutUserNestedInput, {nullable:true})
    results?: QuestResultUpdateManyWithoutUserNestedInput;

    @Field(() => QuestResultArchiveUpdateManyWithoutUserNestedInput, {nullable:true})
    resultArchive?: QuestResultArchiveUpdateManyWithoutUserNestedInput;

    @Field(() => QuestResultArchiveUpdateManyWithoutArchivedByNestedInput, {nullable:true})
    archivedResults?: QuestResultArchiveUpdateManyWithoutArchivedByNestedInput;
}
