import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestWhereInput } from './quest-where.input';
import { Type } from 'class-transformer';
import { QuestOrderByWithAggregationInput } from './quest-order-by-with-aggregation.input';
import { QuestScalarFieldEnum } from './quest-scalar-field.enum';
import { QuestScalarWhereWithAggregatesInput } from './quest-scalar-where-with-aggregates.input';
import { Int } from '@nestjs/graphql';
import { QuestCountAggregateInput } from './quest-count-aggregate.input';
import { QuestMinAggregateInput } from './quest-min-aggregate.input';
import { QuestMaxAggregateInput } from './quest-max-aggregate.input';

@ArgsType()
export class QuestGroupByArgs {

    @Field(() => QuestWhereInput, {nullable:true})
    @Type(() => QuestWhereInput)
    where?: QuestWhereInput;

    @Field(() => [QuestOrderByWithAggregationInput], {nullable:true})
    orderBy?: Array<QuestOrderByWithAggregationInput>;

    @Field(() => [QuestScalarFieldEnum], {nullable:false})
    by!: Array<`${QuestScalarFieldEnum}`>;

    @Field(() => QuestScalarWhereWithAggregatesInput, {nullable:true})
    having?: QuestScalarWhereWithAggregatesInput;

    @Field(() => Int, {nullable:true})
    take?: number;

    @Field(() => Int, {nullable:true})
    skip?: number;

    @Field(() => QuestCountAggregateInput, {nullable:true})
    _count?: QuestCountAggregateInput;

    @Field(() => QuestMinAggregateInput, {nullable:true})
    _min?: QuestMinAggregateInput;

    @Field(() => QuestMaxAggregateInput, {nullable:true})
    _max?: QuestMaxAggregateInput;
}
