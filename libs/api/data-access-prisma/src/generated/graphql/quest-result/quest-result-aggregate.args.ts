import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultWhereInput } from './quest-result-where.input';
import { Type } from 'class-transformer';
import { QuestResultOrderByWithRelationInput } from './quest-result-order-by-with-relation.input';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';
import { Int } from '@nestjs/graphql';
import { QuestResultCountAggregateInput } from './quest-result-count-aggregate.input';
import { QuestResultAvgAggregateInput } from './quest-result-avg-aggregate.input';
import { QuestResultSumAggregateInput } from './quest-result-sum-aggregate.input';
import { QuestResultMinAggregateInput } from './quest-result-min-aggregate.input';
import { QuestResultMaxAggregateInput } from './quest-result-max-aggregate.input';

@ArgsType()
export class QuestResultAggregateArgs {

    @Field(() => QuestResultWhereInput, {nullable:true})
    @Type(() => QuestResultWhereInput)
    where?: QuestResultWhereInput;

    @Field(() => [QuestResultOrderByWithRelationInput], {nullable:true})
    orderBy?: Array<QuestResultOrderByWithRelationInput>;

    @Field(() => QuestResultWhereUniqueInput, {nullable:true})
    cursor?: Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>;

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
