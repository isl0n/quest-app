import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultCreateWithoutQuestInput } from './quest-result-create-without-quest.input';

@InputType()
export class QuestResultCreateOrConnectWithoutQuestInput {

    @Field(() => QuestResultWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>;

    @Field(() => QuestResultCreateWithoutQuestInput, {nullable:false})
    @Type(() => QuestResultCreateWithoutQuestInput)
    create!: QuestResultCreateWithoutQuestInput;
}
