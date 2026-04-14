import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFilter } from '../prisma/string-filter.input';
import { DateTimeFilter } from '../prisma/date-time-filter.input';
import { BoolFilter } from '../prisma/bool-filter.input';

@InputType()
export class QuestScalarWhereInput {

    @Field(() => [QuestScalarWhereInput], {nullable:true})
    AND?: Array<QuestScalarWhereInput>;

    @Field(() => [QuestScalarWhereInput], {nullable:true})
    OR?: Array<QuestScalarWhereInput>;

    @Field(() => [QuestScalarWhereInput], {nullable:true})
    NOT?: Array<QuestScalarWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    id?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    title?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    description?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    authorId?: StringFilter;

    @Field(() => DateTimeFilter, {nullable:true})
    createdAt?: DateTimeFilter;

    @Field(() => BoolFilter, {nullable:true})
    isDraft?: BoolFilter;
}
