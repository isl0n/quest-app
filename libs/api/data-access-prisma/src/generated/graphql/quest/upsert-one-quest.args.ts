import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';
import { Type } from 'class-transformer';
import { QuestCreateInput } from './quest-create.input';
import { QuestUpdateInput } from './quest-update.input';

@ArgsType()
export class UpsertOneQuestArgs {

    @Field(() => QuestWhereUniqueInput, {nullable:false})
    @Type(() => QuestWhereUniqueInput)
    where!: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;

    @Field(() => QuestCreateInput, {nullable:false})
    @Type(() => QuestCreateInput)
    create!: QuestCreateInput;

    @Field(() => QuestUpdateInput, {nullable:false})
    @Type(() => QuestUpdateInput)
    update!: QuestUpdateInput;
}
