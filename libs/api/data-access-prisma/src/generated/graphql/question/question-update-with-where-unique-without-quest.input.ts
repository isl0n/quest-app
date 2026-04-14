import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestionWhereUniqueInput } from './question-where-unique.input';
import { Type } from 'class-transformer';
import { QuestionUpdateWithoutQuestInput } from './question-update-without-quest.input';

@InputType()
export class QuestionUpdateWithWhereUniqueWithoutQuestInput {

    @Field(() => QuestionWhereUniqueInput, {nullable:false})
    @Type(() => QuestionWhereUniqueInput)
    where!: Prisma.AtLeast<QuestionWhereUniqueInput, 'id' | 'questId_order'>;

    @Field(() => QuestionUpdateWithoutQuestInput, {nullable:false})
    @Type(() => QuestionUpdateWithoutQuestInput)
    data!: QuestionUpdateWithoutQuestInput;
}
