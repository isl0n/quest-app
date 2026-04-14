import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultCreateWithoutUserInput } from './quest-result-create-without-user.input';
import { Type } from 'class-transformer';
import { QuestResultCreateOrConnectWithoutUserInput } from './quest-result-create-or-connect-without-user.input';
import { QuestResultUpsertWithWhereUniqueWithoutUserInput } from './quest-result-upsert-with-where-unique-without-user.input';
import { QuestResultCreateManyUserInputEnvelope } from './quest-result-create-many-user-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';
import { QuestResultUpdateWithWhereUniqueWithoutUserInput } from './quest-result-update-with-where-unique-without-user.input';
import { QuestResultUpdateManyWithWhereWithoutUserInput } from './quest-result-update-many-with-where-without-user.input';
import { QuestResultScalarWhereInput } from './quest-result-scalar-where.input';

@InputType()
export class QuestResultUncheckedUpdateManyWithoutUserNestedInput {

    @Field(() => [QuestResultCreateWithoutUserInput], {nullable:true})
    @Type(() => QuestResultCreateWithoutUserInput)
    create?: Array<QuestResultCreateWithoutUserInput>;

    @Field(() => [QuestResultCreateOrConnectWithoutUserInput], {nullable:true})
    @Type(() => QuestResultCreateOrConnectWithoutUserInput)
    connectOrCreate?: Array<QuestResultCreateOrConnectWithoutUserInput>;

    @Field(() => [QuestResultUpsertWithWhereUniqueWithoutUserInput], {nullable:true})
    @Type(() => QuestResultUpsertWithWhereUniqueWithoutUserInput)
    upsert?: Array<QuestResultUpsertWithWhereUniqueWithoutUserInput>;

    @Field(() => QuestResultCreateManyUserInputEnvelope, {nullable:true})
    @Type(() => QuestResultCreateManyUserInputEnvelope)
    createMany?: QuestResultCreateManyUserInputEnvelope;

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

    @Field(() => [QuestResultUpdateWithWhereUniqueWithoutUserInput], {nullable:true})
    @Type(() => QuestResultUpdateWithWhereUniqueWithoutUserInput)
    update?: Array<QuestResultUpdateWithWhereUniqueWithoutUserInput>;

    @Field(() => [QuestResultUpdateManyWithWhereWithoutUserInput], {nullable:true})
    @Type(() => QuestResultUpdateManyWithWhereWithoutUserInput)
    updateMany?: Array<QuestResultUpdateManyWithWhereWithoutUserInput>;

    @Field(() => [QuestResultScalarWhereInput], {nullable:true})
    @Type(() => QuestResultScalarWhereInput)
    deleteMany?: Array<QuestResultScalarWhereInput>;
}
