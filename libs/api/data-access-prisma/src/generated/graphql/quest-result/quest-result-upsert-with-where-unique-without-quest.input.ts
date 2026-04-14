import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultUpdateWithoutQuestInput } from './quest-result-update-without-quest.input';
import { QuestResultCreateWithoutQuestInput } from './quest-result-create-without-quest.input';

@InputType()
export class QuestResultUpsertWithWhereUniqueWithoutQuestInput {

    @Field(() => QuestResultWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>;

    @Field(() => QuestResultUpdateWithoutQuestInput, {nullable:false})
    @Type(() => QuestResultUpdateWithoutQuestInput)
    update!: QuestResultUpdateWithoutQuestInput;

    @Field(() => QuestResultCreateWithoutQuestInput, {nullable:false})
    @Type(() => QuestResultCreateWithoutQuestInput)
    create!: QuestResultCreateWithoutQuestInput;
}
