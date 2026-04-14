import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { AnswerQuestionIdTextCompoundUniqueInput } from './answer-question-id-text-compound-unique.input';
import { AnswerWhereInput } from './answer-where.input';
import { StringFilter } from '../prisma/string-filter.input';
import { BoolFilter } from '../prisma/bool-filter.input';
import { QuestionScalarRelationFilter } from '../question/question-scalar-relation-filter.input';

@InputType()
export class AnswerWhereUniqueInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => AnswerQuestionIdTextCompoundUniqueInput, {nullable:true})
    questionId_text?: AnswerQuestionIdTextCompoundUniqueInput;

    @Field(() => [AnswerWhereInput], {nullable:true})
    AND?: Array<AnswerWhereInput>;

    @Field(() => [AnswerWhereInput], {nullable:true})
    OR?: Array<AnswerWhereInput>;

    @Field(() => [AnswerWhereInput], {nullable:true})
    NOT?: Array<AnswerWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    text?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    questionId?: StringFilter;

    @Field(() => BoolFilter, {nullable:true})
    isCorrect?: BoolFilter;

    @Field(() => QuestionScalarRelationFilter, {nullable:true})
    question?: QuestionScalarRelationFilter;
}
