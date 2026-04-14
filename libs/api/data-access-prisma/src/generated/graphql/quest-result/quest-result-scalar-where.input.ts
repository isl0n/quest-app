import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { StringFilter } from '../prisma/string-filter.input';
import { IntFilter } from '../prisma/int-filter.input';
import { DateTimeFilter } from '../prisma/date-time-filter.input';

@InputType()
export class QuestResultScalarWhereInput {

    @Field(() => [QuestResultScalarWhereInput], {nullable:true})
    AND?: Array<QuestResultScalarWhereInput>;

    @Field(() => [QuestResultScalarWhereInput], {nullable:true})
    OR?: Array<QuestResultScalarWhereInput>;

    @Field(() => [QuestResultScalarWhereInput], {nullable:true})
    NOT?: Array<QuestResultScalarWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    id?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    userId?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    questId?: StringFilter;

    @Field(() => IntFilter, {nullable:true})
    score?: IntFilter;

    @Field(() => DateTimeFilter, {nullable:true})
    completedAt?: DateTimeFilter;
}
