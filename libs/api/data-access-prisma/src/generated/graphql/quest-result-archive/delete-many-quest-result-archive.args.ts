import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultArchiveWhereInput } from './quest-result-archive-where.input';
import { Type } from 'class-transformer';
import { Int } from '@nestjs/graphql';

@ArgsType()
export class DeleteManyQuestResultArchiveArgs {

    @Field(() => QuestResultArchiveWhereInput, {nullable:true})
    @Type(() => QuestResultArchiveWhereInput)
    where?: QuestResultArchiveWhereInput;

    @Field(() => Int, {nullable:true})
    limit?: number;
}
