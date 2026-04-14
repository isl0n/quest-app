import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveUpdateWithoutArchivedByInput } from './quest-result-archive-update-without-archived-by.input';

@InputType()
export class QuestResultArchiveUpdateWithWhereUniqueWithoutArchivedByInput {

    @Field(() => QuestResultArchiveWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>;

    @Field(() => QuestResultArchiveUpdateWithoutArchivedByInput, {nullable:false})
    @Type(() => QuestResultArchiveUpdateWithoutArchivedByInput)
    data!: QuestResultArchiveUpdateWithoutArchivedByInput;
}
