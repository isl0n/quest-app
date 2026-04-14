import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultWhereInput } from './quest-result-where.input';
import { Type } from 'class-transformer';
import { Int } from '@nestjs/graphql';

@ArgsType()
export class DeleteManyQuestResultArgs {

    @Field(() => QuestResultWhereInput, {nullable:true})
    @Type(() => QuestResultWhereInput)
    where?: QuestResultWhereInput;

    @Field(() => Int, {nullable:true})
    limit?: number;
}
