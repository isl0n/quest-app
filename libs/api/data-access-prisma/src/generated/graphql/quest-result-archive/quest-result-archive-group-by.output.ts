import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { QuestResultArchiveCountAggregate } from './quest-result-archive-count-aggregate.output';
import { QuestResultArchiveAvgAggregate } from './quest-result-archive-avg-aggregate.output';
import { QuestResultArchiveSumAggregate } from './quest-result-archive-sum-aggregate.output';
import { QuestResultArchiveMinAggregate } from './quest-result-archive-min-aggregate.output';
import { QuestResultArchiveMaxAggregate } from './quest-result-archive-max-aggregate.output';

@ObjectType()
export class QuestResultArchiveGroupBy {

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

    @Field(() => Date, {nullable:false})
    archivedAt!: Date | string;

    @Field(() => String, {nullable:true})
    archivedById?: string;

    @Field(() => String, {nullable:true})
    reason?: string;

    @Field(() => QuestResultArchiveCountAggregate, {nullable:true})
    _count?: QuestResultArchiveCountAggregate;

    @Field(() => QuestResultArchiveAvgAggregate, {nullable:true})
    _avg?: QuestResultArchiveAvgAggregate;

    @Field(() => QuestResultArchiveSumAggregate, {nullable:true})
    _sum?: QuestResultArchiveSumAggregate;

    @Field(() => QuestResultArchiveMinAggregate, {nullable:true})
    _min?: QuestResultArchiveMinAggregate;

    @Field(() => QuestResultArchiveMaxAggregate, {nullable:true})
    _max?: QuestResultArchiveMaxAggregate;
}
