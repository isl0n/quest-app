import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { Float } from '@nestjs/graphql';

@ObjectType()
export class QuestResultArchiveAvgAggregate {

    @Field(() => Float, {nullable:true})
    score?: number;
}
