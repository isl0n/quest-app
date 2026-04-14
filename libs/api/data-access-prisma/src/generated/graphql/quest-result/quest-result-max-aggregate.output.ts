import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';

@ObjectType()
export class QuestResultMaxAggregate {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => String, {nullable:true})
    userId?: string;

    @Field(() => String, {nullable:true})
    questId?: string;

    @Field(() => Int, {nullable:true})
    score?: number;

    @Field(() => Date, {nullable:true})
    completedAt?: Date | string;
}
