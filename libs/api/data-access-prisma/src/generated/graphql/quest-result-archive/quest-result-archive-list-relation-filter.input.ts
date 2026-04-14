import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveWhereInput } from './quest-result-archive-where.input';

@InputType()
export class QuestResultArchiveListRelationFilter {

    @Field(() => QuestResultArchiveWhereInput, {nullable:true})
    every?: QuestResultArchiveWhereInput;

    @Field(() => QuestResultArchiveWhereInput, {nullable:true})
    some?: QuestResultArchiveWhereInput;

    @Field(() => QuestResultArchiveWhereInput, {nullable:true})
    none?: QuestResultArchiveWhereInput;
}
