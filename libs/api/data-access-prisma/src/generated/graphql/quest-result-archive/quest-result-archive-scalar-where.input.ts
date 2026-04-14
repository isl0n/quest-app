import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFilter } from '../prisma/string-filter.input';
import { IntFilter } from '../prisma/int-filter.input';
import { DateTimeFilter } from '../prisma/date-time-filter.input';
import { StringNullableFilter } from '../prisma/string-nullable-filter.input';

@InputType()
export class QuestResultArchiveScalarWhereInput {

    @Field(() => [QuestResultArchiveScalarWhereInput], {nullable:true})
    AND?: Array<QuestResultArchiveScalarWhereInput>;

    @Field(() => [QuestResultArchiveScalarWhereInput], {nullable:true})
    OR?: Array<QuestResultArchiveScalarWhereInput>;

    @Field(() => [QuestResultArchiveScalarWhereInput], {nullable:true})
    NOT?: Array<QuestResultArchiveScalarWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    id?: StringFilter;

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
}
