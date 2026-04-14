import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultArchiveUpdateInput } from './quest-result-archive-update.input';
import { Type } from 'class-transformer';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';

@ArgsType()
export class UpdateOneQuestResultArchiveArgs {

    @Field(() => QuestResultArchiveUpdateInput, {nullable:false})
    @Type(() => QuestResultArchiveUpdateInput)
    data!: QuestResultArchiveUpdateInput;

    @Field(() => QuestResultArchiveWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>;
}
