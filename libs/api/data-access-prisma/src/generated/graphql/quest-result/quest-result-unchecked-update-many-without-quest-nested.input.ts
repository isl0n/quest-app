import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultCreateWithoutQuestInput } from './quest-result-create-without-quest.input';
import { Type } from 'class-transformer';
import { QuestResultCreateOrConnectWithoutQuestInput } from './quest-result-create-or-connect-without-quest.input';
import { QuestResultUpsertWithWhereUniqueWithoutQuestInput } from './quest-result-upsert-with-where-unique-without-quest.input';
import { QuestResultCreateManyQuestInputEnvelope } from './quest-result-create-many-quest-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';
import { QuestResultUpdateWithWhereUniqueWithoutQuestInput } from './quest-result-update-with-where-unique-without-quest.input';
import { QuestResultUpdateManyWithWhereWithoutQuestInput } from './quest-result-update-many-with-where-without-quest.input';
import { QuestResultScalarWhereInput } from './quest-result-scalar-where.input';

@InputType()
export class QuestResultUncheckedUpdateManyWithoutQuestNestedInput {

    @Field(() => [QuestResultCreateWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultCreateWithoutQuestInput)
    create?: Array<QuestResultCreateWithoutQuestInput>;

    @Field(() => [QuestResultCreateOrConnectWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultCreateOrConnectWithoutQuestInput)
    connectOrCreate?: Array<QuestResultCreateOrConnectWithoutQuestInput>;

    @Field(() => [QuestResultUpsertWithWhereUniqueWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultUpsertWithWhereUniqueWithoutQuestInput)
    upsert?: Array<QuestResultUpsertWithWhereUniqueWithoutQuestInput>;

    @Field(() => QuestResultCreateManyQuestInputEnvelope, {nullable:true})
    @Type(() => QuestResultCreateManyQuestInputEnvelope)
    createMany?: QuestResultCreateManyQuestInputEnvelope;

    @Field(() => [QuestResultWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultWhereUniqueInput)
    set?: Array<Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>>;

    @Field(() => [QuestResultWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultWhereUniqueInput)
    disconnect?: Array<Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>>;

    @Field(() => [QuestResultWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultWhereUniqueInput)
    delete?: Array<Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>>;

    @Field(() => [QuestResultWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>>;

    @Field(() => [QuestResultUpdateWithWhereUniqueWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultUpdateWithWhereUniqueWithoutQuestInput)
    update?: Array<QuestResultUpdateWithWhereUniqueWithoutQuestInput>;

    @Field(() => [QuestResultUpdateManyWithWhereWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultUpdateManyWithWhereWithoutQuestInput)
    updateMany?: Array<QuestResultUpdateManyWithWhereWithoutQuestInput>;

    @Field(() => [QuestResultScalarWhereInput], {nullable:true})
    @Type(() => QuestResultScalarWhereInput)
    deleteMany?: Array<QuestResultScalarWhereInput>;
}
