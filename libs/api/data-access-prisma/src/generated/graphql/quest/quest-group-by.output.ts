import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { QuestCountAggregate } from './quest-count-aggregate.output';
import { QuestMinAggregate } from './quest-min-aggregate.output';
import { QuestMaxAggregate } from './quest-max-aggregate.output';

@ObjectType()
export class QuestGroupBy {

    @Field(() => String, {nullable:false})
    id!: string;

    @Field(() => String, {nullable:false})
    title!: string;

    @Field(() => String, {nullable:false})
    description!: string;

    @Field(() => String, {nullable:false})
    authorId!: string;

    @Field(() => Date, {nullable:false})
    createdAt!: Date | string;

    @Field(() => Boolean, {nullable:false})
    isDraft!: boolean;

    @Field(() => QuestCountAggregate, {nullable:true})
    _count?: QuestCountAggregate;

    @Field(() => QuestMinAggregate, {nullable:true})
    _min?: QuestMinAggregate;

    @Field(() => QuestMaxAggregate, {nullable:true})
    _max?: QuestMaxAggregate;
}
