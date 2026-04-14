import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultUpdateManyMutationInput } from './quest-result-update-many-mutation.input';
import { Type } from 'class-transformer';
import { QuestResultWhereInput } from './quest-result-where.input';
import { Int } from '@nestjs/graphql';

@ArgsType()
export class UpdateManyQuestResultArgs {

    @Field(() => QuestResultUpdateManyMutationInput, {nullable:false})
    @Type(() => QuestResultUpdateManyMutationInput)
    data!: QuestResultUpdateManyMutationInput;

    @Field(() => QuestResultWhereInput, {nullable:true})
    @Type(() => QuestResultWhereInput)
    where?: QuestResultWhereInput;

    @Field(() => Int, {nullable:true})
    limit?: number;
}
