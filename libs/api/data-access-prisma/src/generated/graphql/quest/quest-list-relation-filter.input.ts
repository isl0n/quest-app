import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestWhereInput } from './quest-where.input';

@InputType()
export class QuestListRelationFilter {

    @Field(() => QuestWhereInput, {nullable:true})
    every?: QuestWhereInput;

    @Field(() => QuestWhereInput, {nullable:true})
    some?: QuestWhereInput;

    @Field(() => QuestWhereInput, {nullable:true})
    none?: QuestWhereInput;
}
