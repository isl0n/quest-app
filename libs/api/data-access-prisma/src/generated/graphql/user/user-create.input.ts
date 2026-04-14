import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Role } from '../prisma/role.enum';
import { UserCredentialsCreateNestedOneWithoutUserInput } from '../user-credentials/user-credentials-create-nested-one-without-user.input';
import { QuestCreateNestedManyWithoutAuthorInput } from '../quest/quest-create-nested-many-without-author.input';
import { QuestResultCreateNestedManyWithoutUserInput } from '../quest-result/quest-result-create-nested-many-without-user.input';
import { QuestResultArchiveCreateNestedManyWithoutUserInput } from '../quest-result-archive/quest-result-archive-create-nested-many-without-user.input';
import { QuestResultArchiveCreateNestedManyWithoutArchivedByInput } from '../quest-result-archive/quest-result-archive-create-nested-many-without-archived-by.input';

@InputType()
export class UserCreateInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => String, {nullable:false})
    email!: string;

    @Field(() => String, {nullable:false})
    userName!: string;

    @Field(() => Role, {nullable:true})
    role?: `${Role}`;

    @Field(() => UserCredentialsCreateNestedOneWithoutUserInput, {nullable:true})
    credentials?: UserCredentialsCreateNestedOneWithoutUserInput;

    @Field(() => QuestCreateNestedManyWithoutAuthorInput, {nullable:true})
    authoredQuests?: QuestCreateNestedManyWithoutAuthorInput;

    @Field(() => QuestResultCreateNestedManyWithoutUserInput, {nullable:true})
    results?: QuestResultCreateNestedManyWithoutUserInput;

    @Field(() => QuestResultArchiveCreateNestedManyWithoutUserInput, {nullable:true})
    resultArchive?: QuestResultArchiveCreateNestedManyWithoutUserInput;

    @Field(() => QuestResultArchiveCreateNestedManyWithoutArchivedByInput, {nullable:true})
    archivedResults?: QuestResultArchiveCreateNestedManyWithoutArchivedByInput;
}
