import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveCreateWithoutArchivedByInput } from './quest-result-archive-create-without-archived-by.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveCreateOrConnectWithoutArchivedByInput } from './quest-result-archive-create-or-connect-without-archived-by.input';
import { QuestResultArchiveUpsertWithWhereUniqueWithoutArchivedByInput } from './quest-result-archive-upsert-with-where-unique-without-archived-by.input';
import { QuestResultArchiveCreateManyArchivedByInputEnvelope } from './quest-result-archive-create-many-archived-by-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { QuestResultArchiveUpdateWithWhereUniqueWithoutArchivedByInput } from './quest-result-archive-update-with-where-unique-without-archived-by.input';
import { QuestResultArchiveUpdateManyWithWhereWithoutArchivedByInput } from './quest-result-archive-update-many-with-where-without-archived-by.input';
import { QuestResultArchiveScalarWhereInput } from './quest-result-archive-scalar-where.input';

@InputType()
export class QuestResultArchiveUncheckedUpdateManyWithoutArchivedByNestedInput {

    @Field(() => [QuestResultArchiveCreateWithoutArchivedByInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateWithoutArchivedByInput)
    create?: Array<QuestResultArchiveCreateWithoutArchivedByInput>;

    @Field(() => [QuestResultArchiveCreateOrConnectWithoutArchivedByInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateOrConnectWithoutArchivedByInput)
    connectOrCreate?: Array<QuestResultArchiveCreateOrConnectWithoutArchivedByInput>;

    @Field(() => [QuestResultArchiveUpsertWithWhereUniqueWithoutArchivedByInput], {nullable:true})
    @Type(() => QuestResultArchiveUpsertWithWhereUniqueWithoutArchivedByInput)
    upsert?: Array<QuestResultArchiveUpsertWithWhereUniqueWithoutArchivedByInput>;

    @Field(() => QuestResultArchiveCreateManyArchivedByInputEnvelope, {nullable:true})
    @Type(() => QuestResultArchiveCreateManyArchivedByInputEnvelope)
    createMany?: QuestResultArchiveCreateManyArchivedByInputEnvelope;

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

    @Field(() => [QuestResultArchiveUpdateWithWhereUniqueWithoutArchivedByInput], {nullable:true})
    @Type(() => QuestResultArchiveUpdateWithWhereUniqueWithoutArchivedByInput)
    update?: Array<QuestResultArchiveUpdateWithWhereUniqueWithoutArchivedByInput>;

    @Field(() => [QuestResultArchiveUpdateManyWithWhereWithoutArchivedByInput], {nullable:true})
    @Type(() => QuestResultArchiveUpdateManyWithWhereWithoutArchivedByInput)
    updateMany?: Array<QuestResultArchiveUpdateManyWithWhereWithoutArchivedByInput>;

    @Field(() => [QuestResultArchiveScalarWhereInput], {nullable:true})
    @Type(() => QuestResultArchiveScalarWhereInput)
    deleteMany?: Array<QuestResultArchiveScalarWhereInput>;
}
