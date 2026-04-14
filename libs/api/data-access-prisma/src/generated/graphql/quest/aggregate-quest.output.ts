import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { QuestCountAggregate } from './quest-count-aggregate.output';
import { QuestMinAggregate } from './quest-min-aggregate.output';
import { QuestMaxAggregate } from './quest-max-aggregate.output';

@ObjectType()
export class AggregateQuest {

    @Field(() => QuestCountAggregate, {nullable:true})
    _count?: QuestCountAggregate;

    @Field(() => QuestMinAggregate, {nullable:true})
    _min?: QuestMinAggregate;

    @Field(() => QuestMaxAggregate, {nullable:true})
    _max?: QuestMaxAggregate;
}
