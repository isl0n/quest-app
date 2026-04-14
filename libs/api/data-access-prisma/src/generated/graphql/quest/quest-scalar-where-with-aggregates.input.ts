import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringWithAggregatesFilter } from '../prisma/string-with-aggregates-filter.input';
import { DateTimeWithAggregatesFilter } from '../prisma/date-time-with-aggregates-filter.input';
import { BoolWithAggregatesFilter } from '../prisma/bool-with-aggregates-filter.input';

@InputType()
export class QuestScalarWhereWithAggregatesInput {

    @Field(() => [QuestScalarWhereWithAggregatesInput], {nullable:true})
    AND?: Array<QuestScalarWhereWithAggregatesInput>;

    @Field(() => [QuestScalarWhereWithAggregatesInput], {nullable:true})
    OR?: Array<QuestScalarWhereWithAggregatesInput>;

    @Field(() => [QuestScalarWhereWithAggregatesInput], {nullable:true})
    NOT?: Array<QuestScalarWhereWithAggregatesInput>;

    @Field(() => StringWithAggregatesFilter, {nullable:true})
    id?: StringWithAggregatesFilter;

    @Field(() => StringWithAggregatesFilter, {nullable:true})
    title?: StringWithAggregatesFilter;

    @Field(() => StringWithAggregatesFilter, {nullable:true})
    description?: StringWithAggregatesFilter;

    @Field(() => StringWithAggregatesFilter, {nullable:true})
    authorId?: StringWithAggregatesFilter;

    @Field(() => DateTimeWithAggregatesFilter, {nullable:true})
    createdAt?: DateTimeWithAggregatesFilter;

    @Field(() => BoolWithAggregatesFilter, {nullable:true})
    isDraft?: BoolWithAggregatesFilter;
}
