import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveCreateWithoutArchivedByInput } from './quest-result-archive-create-without-archived-by.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveCreateOrConnectWithoutArchivedByInput } from './quest-result-archive-create-or-connect-without-archived-by.input';
import { QuestResultArchiveCreateManyArchivedByInputEnvelope } from './quest-result-archive-create-many-archived-by-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';

@InputType()
export class QuestResultArchiveUncheckedCreateNestedManyWithoutArchivedByInput {

    @Field(() => [QuestResultArchiveCreateWithoutArchivedByInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateWithoutArchivedByInput)
    create?: Array<QuestResultArchiveCreateWithoutArchivedByInput>;

    @Field(() => [QuestResultArchiveCreateOrConnectWithoutArchivedByInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateOrConnectWithoutArchivedByInput)
    connectOrCreate?: Array<QuestResultArchiveCreateOrConnectWithoutArchivedByInput>;

    @Field(() => QuestResultArchiveCreateManyArchivedByInputEnvelope, {nullable:true})
    @Type(() => QuestResultArchiveCreateManyArchivedByInputEnvelope)
    createMany?: QuestResultArchiveCreateManyArchivedByInputEnvelope;

    @Field(() => [QuestResultArchiveWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>>;
}
