import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveCreateWithoutQuestInput } from './quest-result-archive-create-without-quest.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveCreateOrConnectWithoutQuestInput } from './quest-result-archive-create-or-connect-without-quest.input';
import { QuestResultArchiveCreateManyQuestInputEnvelope } from './quest-result-archive-create-many-quest-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';

@InputType()
export class QuestResultArchiveUncheckedCreateNestedManyWithoutQuestInput {

    @Field(() => [QuestResultArchiveCreateWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateWithoutQuestInput)
    create?: Array<QuestResultArchiveCreateWithoutQuestInput>;

    @Field(() => [QuestResultArchiveCreateOrConnectWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateOrConnectWithoutQuestInput)
    connectOrCreate?: Array<QuestResultArchiveCreateOrConnectWithoutQuestInput>;

    @Field(() => QuestResultArchiveCreateManyQuestInputEnvelope, {nullable:true})
    @Type(() => QuestResultArchiveCreateManyQuestInputEnvelope)
    createMany?: QuestResultArchiveCreateManyQuestInputEnvelope;

    @Field(() => [QuestResultArchiveWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>>;
}
