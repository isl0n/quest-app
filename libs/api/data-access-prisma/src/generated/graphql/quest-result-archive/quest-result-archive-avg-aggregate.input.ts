import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';

@InputType()
export class QuestResultArchiveAvgAggregateInput {

    @Field(() => Boolean, {nullable:true})
    score?: true;
}
