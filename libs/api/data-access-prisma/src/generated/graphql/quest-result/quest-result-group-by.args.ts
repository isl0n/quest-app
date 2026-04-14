import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultWhereInput } from './quest-result-where.input';
import { Type } from 'class-transformer';
import { QuestResultOrderByWithAggregationInput } from './quest-result-order-by-with-aggregation.input';
import { QuestResultScalarFieldEnum } from './quest-result-scalar-field.enum';
import { QuestResultScalarWhereWithAggregatesInput } from './quest-result-scalar-where-with-aggregates.input';
import { Int } from '@nestjs/graphql';
import { QuestResultCountAggregateInput } from './quest-result-count-aggregate.input';
import { QuestResultAvgAggregateInput } from './quest-result-avg-aggregate.input';
import { QuestResultSumAggregateInput } from './quest-result-sum-aggregate.input';
import { QuestResultMinAggregateInput } from './quest-result-min-aggregate.input';
import { QuestResultMaxAggregateInput } from './quest-result-max-aggregate.input';

@ArgsType()
export class QuestResultGroupByArgs {

    @Field(() => QuestResultWhereInput, {nullable:true})
    @Type(() => QuestResultWhereInput)
    where?: QuestResultWhereInput;

    @Field(() => [QuestResultOrderByWithAggregationInput], {nullable:true})
    orderBy?: Array<QuestResultOrderByWithAggregationInput>;

    @Field(() => [QuestResultScalarFieldEnum], {nullable:false})
    by!: Array<`${QuestResultScalarFieldEnum}`>;

    @Field(() => QuestResultScalarWhereWithAggregatesInput, {nullable:true})
    having?: QuestResultScalarWhereWithAggregatesInput;

    @Field(() => Int, {nullable:true})
    take?: number;

    @Field(() => Int, {nullable:true})
    skip?: number;

    @Field(() => QuestResultCountAggregateInput, {nullable:true})
    _count?: QuestResultCountAggregateInput;

    @Field(() => QuestResultAvgAggregateInput, {nullable:true})
    _avg?: QuestResultAvgAggregateInput;

    @Field(() => QuestResultSumAggregateInput, {nullable:true})
    _sum?: QuestResultSumAggregateInput;

    @Field(() => QuestResultMinAggregateInput, {nullable:true})
    _min?: QuestResultMinAggregateInput;

    @Field(() => QuestResultMaxAggregateInput, {nullable:true})
    _max?: QuestResultMaxAggregateInput;
}
