import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFilter } from '../prisma/string-filter.input';
import { BoolFilter } from '../prisma/bool-filter.input';

@InputType()
export class AnswerScalarWhereInput {

    @Field(() => [AnswerScalarWhereInput], {nullable:true})
    AND?: Array<AnswerScalarWhereInput>;

    @Field(() => [AnswerScalarWhereInput], {nullable:true})
    OR?: Array<AnswerScalarWhereInput>;

    @Field(() => [AnswerScalarWhereInput], {nullable:true})
    NOT?: Array<AnswerScalarWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    id?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    text?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    questionId?: StringFilter;

    @Field(() => BoolFilter, {nullable:true})
    isCorrect?: BoolFilter;
}
