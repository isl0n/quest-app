import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultCreateInput } from './quest-result-create.input';
import { QuestResultUpdateInput } from './quest-result-update.input';

@ArgsType()
export class UpsertOneQuestResultArgs {

    @Field(() => QuestResultWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>;

    @Field(() => QuestResultCreateInput, {nullable:false})
    @Type(() => QuestResultCreateInput)
    create!: QuestResultCreateInput;

    @Field(() => QuestResultUpdateInput, {nullable:false})
    @Type(() => QuestResultUpdateInput)
    update!: QuestResultUpdateInput;
}
