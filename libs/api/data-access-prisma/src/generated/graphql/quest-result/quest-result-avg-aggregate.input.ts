import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';

@InputType()
export class QuestResultAvgAggregateInput {

    @Field(() => Boolean, {nullable:true})
    score?: true;
}
