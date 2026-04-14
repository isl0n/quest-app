import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestUpdateManyMutationInput } from './quest-update-many-mutation.input';
import { Type } from 'class-transformer';
import { QuestWhereInput } from './quest-where.input';
import { Int } from '@nestjs/graphql';

@ArgsType()
export class UpdateManyQuestArgs {

    @Field(() => QuestUpdateManyMutationInput, {nullable:false})
    @Type(() => QuestUpdateManyMutationInput)
    data!: QuestUpdateManyMutationInput;

    @Field(() => QuestWhereInput, {nullable:true})
    @Type(() => QuestWhereInput)
    where?: QuestWhereInput;

    @Field(() => Int, {nullable:true})
    limit?: number;
}
