import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringWithAggregatesFilter } from '../prisma/string-with-aggregates-filter.input';
import { IntWithAggregatesFilter } from '../prisma/int-with-aggregates-filter.input';
import { DateTimeWithAggregatesFilter } from '../prisma/date-time-with-aggregates-filter.input';

@InputType()
export class QuestResultScalarWhereWithAggregatesInput {

    @Field(() => [QuestResultScalarWhereWithAggregatesInput], {nullable:true})
    AND?: Array<QuestResultScalarWhereWithAggregatesInput>;

    @Field(() => [QuestResultScalarWhereWithAggregatesInput], {nullable:true})
    OR?: Array<QuestResultScalarWhereWithAggregatesInput>;

    @Field(() => [QuestResultScalarWhereWithAggregatesInput], {nullable:true})
    NOT?: Array<QuestResultScalarWhereWithAggregatesInput>;

    @Field(() => StringWithAggregatesFilter, {nullable:true})
    id?: StringWithAggregatesFilter;

    @Field(() => StringWithAggregatesFilter, {nullable:true})
    userId?: StringWithAggregatesFilter;

    @Field(() => StringWithAggregatesFilter, {nullable:true})
    questId?: StringWithAggregatesFilter;

    @Field(() => IntWithAggregatesFilter, {nullable:true})
    score?: IntWithAggregatesFilter;

    @Field(() => DateTimeWithAggregatesFilter, {nullable:true})
    completedAt?: DateTimeWithAggregatesFilter;
}
