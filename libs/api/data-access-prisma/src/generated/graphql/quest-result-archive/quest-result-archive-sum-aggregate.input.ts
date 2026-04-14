import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';

@InputType()
export class QuestResultArchiveSumAggregateInput {

    @Field(() => Boolean, {nullable:true})
    score?: true;
}
