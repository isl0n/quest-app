import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestUpdateInput } from './quest-update.input';
import { Type } from 'class-transformer';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';

@ArgsType()
export class UpdateOneQuestArgs {

    @Field(() => QuestUpdateInput, {nullable:false})
    @Type(() => QuestUpdateInput)
    data!: QuestUpdateInput;

    @Field(() => QuestWhereUniqueInput, {nullable:false})
    @Type(() => QuestWhereUniqueInput)
    where!: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;
}
