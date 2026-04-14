import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestionWhereUniqueInput } from './question-where-unique.input';
import { Type } from 'class-transformer';
import { QuestionCreateWithoutQuestInput } from './question-create-without-quest.input';

@InputType()
export class QuestionCreateOrConnectWithoutQuestInput {

    @Field(() => QuestionWhereUniqueInput, {nullable:false})
    @Type(() => QuestionWhereUniqueInput)
    where!: Prisma.AtLeast<QuestionWhereUniqueInput, 'id' | 'questId_order'>;

    @Field(() => QuestionCreateWithoutQuestInput, {nullable:false})
    @Type(() => QuestionCreateWithoutQuestInput)
    create!: QuestionCreateWithoutQuestInput;
}
