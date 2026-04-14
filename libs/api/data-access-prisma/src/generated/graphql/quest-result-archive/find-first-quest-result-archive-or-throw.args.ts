import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultArchiveWhereInput } from './quest-result-archive-where.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveOrderByWithRelationInput } from './quest-result-archive-order-by-with-relation.input';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { Int } from '@nestjs/graphql';
import { QuestResultArchiveScalarFieldEnum } from './quest-result-archive-scalar-field.enum';

@ArgsType()
export class FindFirstQuestResultArchiveOrThrowArgs {

    @Field(() => QuestResultArchiveWhereInput, {nullable:true})
    @Type(() => QuestResultArchiveWhereInput)
    where?: QuestResultArchiveWhereInput;

    @Field(() => [QuestResultArchiveOrderByWithRelationInput], {nullable:true})
    orderBy?: Array<QuestResultArchiveOrderByWithRelationInput>;

    @Field(() => QuestResultArchiveWhereUniqueInput, {nullable:true})
    cursor?: Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>;

    @Field(() => Int, {nullable:true})
    take?: number;

    @Field(() => Int, {nullable:true})
    skip?: number;

    @Field(() => [QuestResultArchiveScalarFieldEnum], {nullable:true})
    distinct?: Array<`${QuestResultArchiveScalarFieldEnum}`>;
}
