import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveWhereInput } from './quest-result-archive-where.input';
import { StringFilter } from '../prisma/string-filter.input';
import { IntFilter } from '../prisma/int-filter.input';
import { DateTimeFilter } from '../prisma/date-time-filter.input';
import { StringNullableFilter } from '../prisma/string-nullable-filter.input';
import { UserScalarRelationFilter } from '../user/user-scalar-relation-filter.input';
import { QuestScalarRelationFilter } from '../quest/quest-scalar-relation-filter.input';
import { UserNullableScalarRelationFilter } from '../user/user-nullable-scalar-relation-filter.input';

@InputType()
export class QuestResultArchiveWhereUniqueInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => [QuestResultArchiveWhereInput], {nullable:true})
    AND?: Array<QuestResultArchiveWhereInput>;

    @Field(() => [QuestResultArchiveWhereInput], {nullable:true})
    OR?: Array<QuestResultArchiveWhereInput>;

    @Field(() => [QuestResultArchiveWhereInput], {nullable:true})
    NOT?: Array<QuestResultArchiveWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    userId?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    questId?: StringFilter;

    @Field(() => IntFilter, {nullable:true})
    score?: IntFilter;

    @Field(() => DateTimeFilter, {nullable:true})
    completedAt?: DateTimeFilter;

    @Field(() => DateTimeFilter, {nullable:true})
    archivedAt?: DateTimeFilter;

    @Field(() => StringNullableFilter, {nullable:true})
    archivedById?: StringNullableFilter;

    @Field(() => StringNullableFilter, {nullable:true})
    reason?: StringNullableFilter;

    @Field(() => UserScalarRelationFilter, {nullable:true})
    user?: UserScalarRelationFilter;

    @Field(() => QuestScalarRelationFilter, {nullable:true})
    quest?: QuestScalarRelationFilter;

    @Field(() => UserNullableScalarRelationFilter, {nullable:true})
    archivedBy?: UserNullableScalarRelationFilter;
}
