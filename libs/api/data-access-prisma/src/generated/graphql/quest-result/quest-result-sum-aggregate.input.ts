import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';

@InputType()
export class QuestResultSumAggregateInput {

    @Field(() => Boolean, {nullable:true})
    score?: true;
}
