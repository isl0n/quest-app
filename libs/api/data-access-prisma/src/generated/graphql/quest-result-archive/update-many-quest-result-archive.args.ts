import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultArchiveUpdateManyMutationInput } from './quest-result-archive-update-many-mutation.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveWhereInput } from './quest-result-archive-where.input';
import { Int } from '@nestjs/graphql';

@ArgsType()
export class UpdateManyQuestResultArchiveArgs {

    @Field(() => QuestResultArchiveUpdateManyMutationInput, {nullable:false})
    @Type(() => QuestResultArchiveUpdateManyMutationInput)
    data!: QuestResultArchiveUpdateManyMutationInput;

    @Field(() => QuestResultArchiveWhereInput, {nullable:true})
    @Type(() => QuestResultArchiveWhereInput)
    where?: QuestResultArchiveWhereInput;

    @Field(() => Int, {nullable:true})
    limit?: number;
}
