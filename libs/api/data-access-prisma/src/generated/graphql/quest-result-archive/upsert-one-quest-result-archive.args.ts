import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveCreateInput } from './quest-result-archive-create.input';
import { QuestResultArchiveUpdateInput } from './quest-result-archive-update.input';

@ArgsType()
export class UpsertOneQuestResultArchiveArgs {

    @Field(() => QuestResultArchiveWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>;

    @Field(() => QuestResultArchiveCreateInput, {nullable:false})
    @Type(() => QuestResultArchiveCreateInput)
    create!: QuestResultArchiveCreateInput;

    @Field(() => QuestResultArchiveUpdateInput, {nullable:false})
    @Type(() => QuestResultArchiveUpdateInput)
    update!: QuestResultArchiveUpdateInput;
}
