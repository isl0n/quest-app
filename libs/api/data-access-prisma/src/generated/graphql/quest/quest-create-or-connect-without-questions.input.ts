import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';
import { Type } from 'class-transformer';
import { QuestCreateWithoutQuestionsInput } from './quest-create-without-questions.input';

@InputType()
export class QuestCreateOrConnectWithoutQuestionsInput {

    @Field(() => QuestWhereUniqueInput, {nullable:false})
    @Type(() => QuestWhereUniqueInput)
    where!: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;

    @Field(() => QuestCreateWithoutQuestionsInput, {nullable:false})
    @Type(() => QuestCreateWithoutQuestionsInput)
    create!: QuestCreateWithoutQuestionsInput;
}
