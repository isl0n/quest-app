import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultArchiveWhereInput } from './quest-result-archive-where.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveOrderByWithAggregationInput } from './quest-result-archive-order-by-with-aggregation.input';
import { QuestResultArchiveScalarFieldEnum } from './quest-result-archive-scalar-field.enum';
import { QuestResultArchiveScalarWhereWithAggregatesInput } from './quest-result-archive-scalar-where-with-aggregates.input';
import { Int } from '@nestjs/graphql';
import { QuestResultArchiveCountAggregateInput } from './quest-result-archive-count-aggregate.input';
import { QuestResultArchiveAvgAggregateInput } from './quest-result-archive-avg-aggregate.input';
import { QuestResultArchiveSumAggregateInput } from './quest-result-archive-sum-aggregate.input';
import { QuestResultArchiveMinAggregateInput } from './quest-result-archive-min-aggregate.input';
import { QuestResultArchiveMaxAggregateInput } from './quest-result-archive-max-aggregate.input';

@ArgsType()
export class QuestResultArchiveGroupByArgs {

    @Field(() => QuestResultArchiveWhereInput, {nullable:true})
    @Type(() => QuestResultArchiveWhereInput)
    where?: QuestResultArchiveWhereInput;

    @Field(() => [QuestResultArchiveOrderByWithAggregationInput], {nullable:true})
    orderBy?: Array<QuestResultArchiveOrderByWithAggregationInput>;

    @Field(() => [QuestResultArchiveScalarFieldEnum], {nullable:false})
    by!: Array<`${QuestResultArchiveScalarFieldEnum}`>;

    @Field(() => QuestResultArchiveScalarWhereWithAggregatesInput, {nullable:true})
    having?: QuestResultArchiveScalarWhereWithAggregatesInput;

    @Field(() => Int, {nullable:true})
    take?: number;

    @Field(() => Int, {nullable:true})
    skip?: number;

    @Field(() => QuestResultArchiveCountAggregateInput, {nullable:true})
    _count?: QuestResultArchiveCountAggregateInput;

    @Field(() => QuestResultArchiveAvgAggregateInput, {nullable:true})
    _avg?: QuestResultArchiveAvgAggregateInput;

    @Field(() => QuestResultArchiveSumAggregateInput, {nullable:true})
    _sum?: QuestResultArchiveSumAggregateInput;

    @Field(() => QuestResultArchiveMinAggregateInput, {nullable:true})
    _min?: QuestResultArchiveMinAggregateInput;

    @Field(() => QuestResultArchiveMaxAggregateInput, {nullable:true})
    _max?: QuestResultArchiveMaxAggregateInput;
}
