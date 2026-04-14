import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { QuestResultCountAggregate } from './quest-result-count-aggregate.output';
import { QuestResultAvgAggregate } from './quest-result-avg-aggregate.output';
import { QuestResultSumAggregate } from './quest-result-sum-aggregate.output';
import { QuestResultMinAggregate } from './quest-result-min-aggregate.output';
import { QuestResultMaxAggregate } from './quest-result-max-aggregate.output';

@ObjectType()
export class QuestResultGroupBy {

    @Field(() => String, {nullable:false})
    id!: string;

    @Field(() => String, {nullable:false})
    userId!: string;

    @Field(() => String, {nullable:false})
    questId!: string;

    @Field(() => Int, {nullable:false})
    score!: number;

    @Field(() => Date, {nullable:false})
    completedAt!: Date | string;

    @Field(() => QuestResultCountAggregate, {nullable:true})
    _count?: QuestResultCountAggregate;

    @Field(() => QuestResultAvgAggregate, {nullable:true})
    _avg?: QuestResultAvgAggregate;

    @Field(() => QuestResultSumAggregate, {nullable:true})
    _sum?: QuestResultSumAggregate;

    @Field(() => QuestResultMinAggregate, {nullable:true})
    _min?: QuestResultMinAggregate;

    @Field(() => QuestResultMaxAggregate, {nullable:true})
    _max?: QuestResultMaxAggregate;
}
