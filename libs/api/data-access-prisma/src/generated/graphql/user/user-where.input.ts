import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFilter } from '../prisma/string-filter.input';
import { EnumRoleFilter } from '../prisma/enum-role-filter.input';
import { UserCredentialsNullableScalarRelationFilter } from '../user-credentials/user-credentials-nullable-scalar-relation-filter.input';
import { QuestListRelationFilter } from '../quest/quest-list-relation-filter.input';
import { QuestResultListRelationFilter } from '../quest-result/quest-result-list-relation-filter.input';
import { QuestResultArchiveListRelationFilter } from '../quest-result-archive/quest-result-archive-list-relation-filter.input';

@InputType()
export class UserWhereInput {

    @Field(() => [UserWhereInput], {nullable:true})
    AND?: Array<UserWhereInput>;

    @Field(() => [UserWhereInput], {nullable:true})
    OR?: Array<UserWhereInput>;

    @Field(() => [UserWhereInput], {nullable:true})
    NOT?: Array<UserWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    id?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    email?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    userName?: StringFilter;

    @Field(() => EnumRoleFilter, {nullable:true})
    role?: EnumRoleFilter;

    @Field(() => UserCredentialsNullableScalarRelationFilter, {nullable:true})
    credentials?: UserCredentialsNullableScalarRelationFilter;

    @Field(() => QuestListRelationFilter, {nullable:true})
    authoredQuests?: QuestListRelationFilter;

    @Field(() => QuestResultListRelationFilter, {nullable:true})
    results?: QuestResultListRelationFilter;

    @Field(() => QuestResultArchiveListRelationFilter, {nullable:true})
    resultArchive?: QuestResultArchiveListRelationFilter;

    @Field(() => QuestResultArchiveListRelationFilter, {nullable:true})
    archivedResults?: QuestResultArchiveListRelationFilter;
}
