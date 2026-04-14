import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestWhereInput } from './quest-where.input';
import { Type } from 'class-transformer';
import { Int } from '@nestjs/graphql';

@ArgsType()
export class DeleteManyQuestArgs {

    @Field(() => QuestWhereInput, {nullable:true})
    @Type(() => QuestWhereInput)
    where?: QuestWhereInput;

    @Field(() => Int, {nullable:true})
    limit?: number;
}
