import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFilter } from '../prisma/string-filter.input';
import { IntFilter } from '../prisma/int-filter.input';
import { QuestScalarRelationFilter } from '../quest/quest-scalar-relation-filter.input';
import { AnswerListRelationFilter } from '../answer/answer-list-relation-filter.input';

@InputType()
export class QuestionWhereInput {

    @Field(() => [QuestionWhereInput], {nullable:true})
    AND?: Array<QuestionWhereInput>;

    @Field(() => [QuestionWhereInput], {nullable:true})
    OR?: Array<QuestionWhereInput>;

    @Field(() => [QuestionWhereInput], {nullable:true})
    NOT?: Array<QuestionWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    id?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    text?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    questId?: StringFilter;

    @Field(() => IntFilter, {nullable:true})
    order?: IntFilter;

    @Field(() => QuestScalarRelationFilter, {nullable:true})
    quest?: QuestScalarRelationFilter;

    @Field(() => AnswerListRelationFilter, {nullable:true})
    answers?: AnswerListRelationFilter;
}
