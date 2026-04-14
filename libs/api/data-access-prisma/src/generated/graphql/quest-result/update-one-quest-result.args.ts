import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultUpdateInput } from './quest-result-update.input';
import { Type } from 'class-transformer';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';

@ArgsType()
export class UpdateOneQuestResultArgs {

    @Field(() => QuestResultUpdateInput, {nullable:false})
    @Type(() => QuestResultUpdateInput)
    data!: QuestResultUpdateInput;

    @Field(() => QuestResultWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>;
}
