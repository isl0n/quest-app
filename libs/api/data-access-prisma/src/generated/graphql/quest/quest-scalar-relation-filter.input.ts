import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestWhereInput } from './quest-where.input';

@InputType()
export class QuestScalarRelationFilter {

    @Field(() => QuestWhereInput, {nullable:true})
    is?: QuestWhereInput;

    @Field(() => QuestWhereInput, {nullable:true})
    isNot?: QuestWhereInput;
}
