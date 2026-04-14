import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultWhereInput } from './quest-result-where.input';
import { Type } from 'class-transformer';
import { QuestResultOrderByWithRelationInput } from './quest-result-order-by-with-relation.input';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';
import { Int } from '@nestjs/graphql';
import { QuestResultScalarFieldEnum } from './quest-result-scalar-field.enum';

@ArgsType()
export class FindFirstQuestResultOrThrowArgs {

    @Field(() => QuestResultWhereInput, {nullable:true})
    @Type(() => QuestResultWhereInput)
    where?: QuestResultWhereInput;

    @Field(() => [QuestResultOrderByWithRelationInput], {nullable:true})
    orderBy?: Array<QuestResultOrderByWithRelationInput>;

    @Field(() => QuestResultWhereUniqueInput, {nullable:true})
    cursor?: Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>;

    @Field(() => Int, {nullable:true})
    take?: number;

    @Field(() => Int, {nullable:true})
    skip?: number;

    @Field(() => [QuestResultScalarFieldEnum], {nullable:true})
    distinct?: Array<`${QuestResultScalarFieldEnum}`>;
}
