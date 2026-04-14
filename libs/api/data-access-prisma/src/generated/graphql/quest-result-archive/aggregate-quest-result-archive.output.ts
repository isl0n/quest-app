import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { QuestResultArchiveCountAggregate } from './quest-result-archive-count-aggregate.output';
import { QuestResultArchiveAvgAggregate } from './quest-result-archive-avg-aggregate.output';
import { QuestResultArchiveSumAggregate } from './quest-result-archive-sum-aggregate.output';
import { QuestResultArchiveMinAggregate } from './quest-result-archive-min-aggregate.output';
import { QuestResultArchiveMaxAggregate } from './quest-result-archive-max-aggregate.output';

@ObjectType()
export class AggregateQuestResultArchive {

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
