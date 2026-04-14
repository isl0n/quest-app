import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveCreateWithoutQuestInput } from './quest-result-archive-create-without-quest.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveCreateOrConnectWithoutQuestInput } from './quest-result-archive-create-or-connect-without-quest.input';
import { QuestResultArchiveUpsertWithWhereUniqueWithoutQuestInput } from './quest-result-archive-upsert-with-where-unique-without-quest.input';
import { QuestResultArchiveCreateManyQuestInputEnvelope } from './quest-result-archive-create-many-quest-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { QuestResultArchiveUpdateWithWhereUniqueWithoutQuestInput } from './quest-result-archive-update-with-where-unique-without-quest.input';
import { QuestResultArchiveUpdateManyWithWhereWithoutQuestInput } from './quest-result-archive-update-many-with-where-without-quest.input';
import { QuestResultArchiveScalarWhereInput } from './quest-result-archive-scalar-where.input';

@InputType()
export class QuestResultArchiveUncheckedUpdateManyWithoutQuestNestedInput {

    @Field(() => [QuestResultArchiveCreateWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateWithoutQuestInput)
    create?: Array<QuestResultArchiveCreateWithoutQuestInput>;

    @Field(() => [QuestResultArchiveCreateOrConnectWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateOrConnectWithoutQuestInput)
    connectOrCreate?: Array<QuestResultArchiveCreateOrConnectWithoutQuestInput>;

    @Field(() => [QuestResultArchiveUpsertWithWhereUniqueWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultArchiveUpsertWithWhereUniqueWithoutQuestInput)
    upsert?: Array<QuestResultArchiveUpsertWithWhereUniqueWithoutQuestInput>;

    @Field(() => QuestResultArchiveCreateManyQuestInputEnvelope, {nullable:true})
    @Type(() => QuestResultArchiveCreateManyQuestInputEnvelope)
    createMany?: QuestResultArchiveCreateManyQuestInputEnvelope;

    @Field(() => [QuestResultArchiveWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    set?: Array<Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>>;

    @Field(() => [QuestResultArchiveWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    disconnect?: Array<Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>>;

    @Field(() => [QuestResultArchiveWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    delete?: Array<Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>>;

    @Field(() => [QuestResultArchiveWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>>;

    @Field(() => [QuestResultArchiveUpdateWithWhereUniqueWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultArchiveUpdateWithWhereUniqueWithoutQuestInput)
    update?: Array<QuestResultArchiveUpdateWithWhereUniqueWithoutQuestInput>;

    @Field(() => [QuestResultArchiveUpdateManyWithWhereWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultArchiveUpdateManyWithWhereWithoutQuestInput)
    updateMany?: Array<QuestResultArchiveUpdateManyWithWhereWithoutQuestInput>;

    @Field(() => [QuestResultArchiveScalarWhereInput], {nullable:true})
    @Type(() => QuestResultArchiveScalarWhereInput)
    deleteMany?: Array<QuestResultArchiveScalarWhereInput>;
}
