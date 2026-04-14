import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveCreateWithoutArchivedByInput } from './quest-result-archive-create-without-archived-by.input';

@InputType()
export class QuestResultArchiveCreateOrConnectWithoutArchivedByInput {

    @Field(() => QuestResultArchiveWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>;

    @Field(() => QuestResultArchiveCreateWithoutArchivedByInput, {nullable:false})
    @Type(() => QuestResultArchiveCreateWithoutArchivedByInput)
    create!: QuestResultArchiveCreateWithoutArchivedByInput;
}
