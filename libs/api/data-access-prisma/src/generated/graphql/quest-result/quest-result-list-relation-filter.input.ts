import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultWhereInput } from './quest-result-where.input';

@InputType()
export class QuestResultListRelationFilter {

    @Field(() => QuestResultWhereInput, {nullable:true})
    every?: QuestResultWhereInput;

    @Field(() => QuestResultWhereInput, {nullable:true})
    some?: QuestResultWhereInput;

    @Field(() => QuestResultWhereInput, {nullable:true})
    none?: QuestResultWhereInput;
}
