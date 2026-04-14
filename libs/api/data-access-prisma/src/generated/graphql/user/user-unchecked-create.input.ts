import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Role } from '../prisma/role.enum';
import { UserCredentialsUncheckedCreateNestedOneWithoutUserInput } from '../user-credentials/user-credentials-unchecked-create-nested-one-without-user.input';
import { QuestUncheckedCreateNestedManyWithoutAuthorInput } from '../quest/quest-unchecked-create-nested-many-without-author.input';
import { QuestResultUncheckedCreateNestedManyWithoutUserInput } from '../quest-result/quest-result-unchecked-create-nested-many-without-user.input';
import { QuestResultArchiveUncheckedCreateNestedManyWithoutUserInput } from '../quest-result-archive/quest-result-archive-unchecked-create-nested-many-without-user.input';
import { QuestResultArchiveUncheckedCreateNestedManyWithoutArchivedByInput } from '../quest-result-archive/quest-result-archive-unchecked-create-nested-many-without-archived-by.input';

@InputType()
export class UserUncheckedCreateInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => String, {nullable:false})
    email!: string;

    @Field(() => String, {nullable:false})
    userName!: string;

    @Field(() => Role, {nullable:true})
    role?: `${Role}`;

    @Field(() => UserCredentialsUncheckedCreateNestedOneWithoutUserInput, {nullable:true})
    credentials?: UserCredentialsUncheckedCreateNestedOneWithoutUserInput;

    @Field(() => QuestUncheckedCreateNestedManyWithoutAuthorInput, {nullable:true})
    authoredQuests?: QuestUncheckedCreateNestedManyWithoutAuthorInput;

    @Field(() => QuestResultUncheckedCreateNestedManyWithoutUserInput, {nullable:true})
    results?: QuestResultUncheckedCreateNestedManyWithoutUserInput;

    @Field(() => QuestResultArchiveUncheckedCreateNestedManyWithoutUserInput, {nullable:true})
    resultArchive?: QuestResultArchiveUncheckedCreateNestedManyWithoutUserInput;

    @Field(() => QuestResultArchiveUncheckedCreateNestedManyWithoutArchivedByInput, {nullable:true})
    archivedResults?: QuestResultArchiveUncheckedCreateNestedManyWithoutArchivedByInput;
}
