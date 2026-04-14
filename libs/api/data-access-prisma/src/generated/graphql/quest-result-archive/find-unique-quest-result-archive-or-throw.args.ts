import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { Type } from 'class-transformer';

@ArgsType()
export class FindUniqueQuestResultArchiveOrThrowArgs {

    @Field(() => QuestResultArchiveWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>;
}
