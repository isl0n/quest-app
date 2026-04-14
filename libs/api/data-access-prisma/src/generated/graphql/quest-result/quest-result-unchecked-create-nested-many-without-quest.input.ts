import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultCreateWithoutQuestInput } from './quest-result-create-without-quest.input';
import { Type } from 'class-transformer';
import { QuestResultCreateOrConnectWithoutQuestInput } from './quest-result-create-or-connect-without-quest.input';
import { QuestResultCreateManyQuestInputEnvelope } from './quest-result-create-many-quest-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';

@InputType()
export class QuestResultUncheckedCreateNestedManyWithoutQuestInput {

    @Field(() => [QuestResultCreateWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultCreateWithoutQuestInput)
    create?: Array<QuestResultCreateWithoutQuestInput>;

    @Field(() => [QuestResultCreateOrConnectWithoutQuestInput], {nullable:true})
    @Type(() => QuestResultCreateOrConnectWithoutQuestInput)
    connectOrCreate?: Array<QuestResultCreateOrConnectWithoutQuestInput>;

    @Field(() => QuestResultCreateManyQuestInputEnvelope, {nullable:true})
    @Type(() => QuestResultCreateManyQuestInputEnvelope)
    createMany?: QuestResultCreateManyQuestInputEnvelope;

    @Field(() => [QuestResultWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>>;
}
