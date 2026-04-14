import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveUpdateWithoutQuestInput } from './quest-result-archive-update-without-quest.input';
import { QuestResultArchiveCreateWithoutQuestInput } from './quest-result-archive-create-without-quest.input';

@InputType()
export class QuestResultArchiveUpsertWithWhereUniqueWithoutQuestInput {

    @Field(() => QuestResultArchiveWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>;

    @Field(() => QuestResultArchiveUpdateWithoutQuestInput, {nullable:false})
    @Type(() => QuestResultArchiveUpdateWithoutQuestInput)
    update!: QuestResultArchiveUpdateWithoutQuestInput;

    @Field(() => QuestResultArchiveCreateWithoutQuestInput, {nullable:false})
    @Type(() => QuestResultArchiveCreateWithoutQuestInput)
    create!: QuestResultArchiveCreateWithoutQuestInput;
}
