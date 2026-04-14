import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveCreateWithoutUserInput } from './quest-result-archive-create-without-user.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveCreateOrConnectWithoutUserInput } from './quest-result-archive-create-or-connect-without-user.input';
import { QuestResultArchiveUpsertWithWhereUniqueWithoutUserInput } from './quest-result-archive-upsert-with-where-unique-without-user.input';
import { QuestResultArchiveCreateManyUserInputEnvelope } from './quest-result-archive-create-many-user-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { QuestResultArchiveUpdateWithWhereUniqueWithoutUserInput } from './quest-result-archive-update-with-where-unique-without-user.input';
import { QuestResultArchiveUpdateManyWithWhereWithoutUserInput } from './quest-result-archive-update-many-with-where-without-user.input';
import { QuestResultArchiveScalarWhereInput } from './quest-result-archive-scalar-where.input';

@InputType()
export class QuestResultArchiveUncheckedUpdateManyWithoutUserNestedInput {

    @Field(() => [QuestResultArchiveCreateWithoutUserInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateWithoutUserInput)
    create?: Array<QuestResultArchiveCreateWithoutUserInput>;

    @Field(() => [QuestResultArchiveCreateOrConnectWithoutUserInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateOrConnectWithoutUserInput)
    connectOrCreate?: Array<QuestResultArchiveCreateOrConnectWithoutUserInput>;

    @Field(() => [QuestResultArchiveUpsertWithWhereUniqueWithoutUserInput], {nullable:true})
    @Type(() => QuestResultArchiveUpsertWithWhereUniqueWithoutUserInput)
    upsert?: Array<QuestResultArchiveUpsertWithWhereUniqueWithoutUserInput>;

    @Field(() => QuestResultArchiveCreateManyUserInputEnvelope, {nullable:true})
    @Type(() => QuestResultArchiveCreateManyUserInputEnvelope)
    createMany?: QuestResultArchiveCreateManyUserInputEnvelope;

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

    @Field(() => [QuestResultArchiveUpdateWithWhereUniqueWithoutUserInput], {nullable:true})
    @Type(() => QuestResultArchiveUpdateWithWhereUniqueWithoutUserInput)
    update?: Array<QuestResultArchiveUpdateWithWhereUniqueWithoutUserInput>;

    @Field(() => [QuestResultArchiveUpdateManyWithWhereWithoutUserInput], {nullable:true})
    @Type(() => QuestResultArchiveUpdateManyWithWhereWithoutUserInput)
    updateMany?: Array<QuestResultArchiveUpdateManyWithWhereWithoutUserInput>;

    @Field(() => [QuestResultArchiveScalarWhereInput], {nullable:true})
    @Type(() => QuestResultArchiveScalarWhereInput)
    deleteMany?: Array<QuestResultArchiveScalarWhereInput>;
}
