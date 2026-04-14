import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestWhereInput } from './quest-where.input';
import { StringFilter } from '../prisma/string-filter.input';
import { DateTimeFilter } from '../prisma/date-time-filter.input';
import { BoolFilter } from '../prisma/bool-filter.input';
import { UserScalarRelationFilter } from '../user/user-scalar-relation-filter.input';
import { QuestionListRelationFilter } from '../question/question-list-relation-filter.input';
import { QuestResultListRelationFilter } from '../quest-result/quest-result-list-relation-filter.input';
import { QuestResultArchiveListRelationFilter } from '../quest-result-archive/quest-result-archive-list-relation-filter.input';

@InputType()
export class QuestWhereUniqueInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => String, {nullable:true})
    title?: string;

    @Field(() => [QuestWhereInput], {nullable:true})
    AND?: Array<QuestWhereInput>;

    @Field(() => [QuestWhereInput], {nullable:true})
    OR?: Array<QuestWhereInput>;

    @Field(() => [QuestWhereInput], {nullable:true})
    NOT?: Array<QuestWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    description?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    authorId?: StringFilter;

    @Field(() => DateTimeFilter, {nullable:true})
    createdAt?: DateTimeFilter;

    @Field(() => BoolFilter, {nullable:true})
    isDraft?: BoolFilter;

    @Field(() => UserScalarRelationFilter, {nullable:true})
    author?: UserScalarRelationFilter;

    @Field(() => QuestionListRelationFilter, {nullable:true})
    questions?: QuestionListRelationFilter;

    @Field(() => QuestResultListRelationFilter, {nullable:true})
    results?: QuestResultListRelationFilter;

    @Field(() => QuestResultArchiveListRelationFilter, {nullable:true})
    resultArchive?: QuestResultArchiveListRelationFilter;
}
