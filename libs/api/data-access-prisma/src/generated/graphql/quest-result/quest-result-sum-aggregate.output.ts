import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';

@ObjectType()
export class QuestResultSumAggregate {

    @Field(() => Int, {nullable:true})
    score?: number;
}
