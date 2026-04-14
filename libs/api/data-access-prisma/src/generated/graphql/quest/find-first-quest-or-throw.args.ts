import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestWhereInput } from './quest-where.input';
import { Type } from 'class-transformer';
import { QuestOrderByWithRelationInput } from './quest-order-by-with-relation.input';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';
import { Int } from '@nestjs/graphql';
import { QuestScalarFieldEnum } from './quest-scalar-field.enum';

@ArgsType()
export class FindFirstQuestOrThrowArgs {

    @Field(() => QuestWhereInput, {nullable:true})
    @Type(() => QuestWhereInput)
    where?: QuestWhereInput;

    @Field(() => [QuestOrderByWithRelationInput], {nullable:true})
    orderBy?: Array<QuestOrderByWithRelationInput>;

    @Field(() => QuestWhereUniqueInput, {nullable:true})
    cursor?: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;

    @Field(() => Int, {nullable:true})
    take?: number;

    @Field(() => Int, {nullable:true})
    skip?: number;

    @Field(() => [QuestScalarFieldEnum], {nullable:true})
    distinct?: Array<`${QuestScalarFieldEnum}`>;
}
