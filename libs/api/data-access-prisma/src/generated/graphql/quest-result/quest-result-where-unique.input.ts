import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultUserIdQuestIdCompoundUniqueInput } from './quest-result-user-id-quest-id-compound-unique.input';
import { QuestResultWhereInput } from './quest-result-where.input';
import { StringFilter } from '../prisma/string-filter.input';
import { IntFilter } from '../prisma/int-filter.input';
import { DateTimeFilter } from '../prisma/date-time-filter.input';
import { UserScalarRelationFilter } from '../user/user-scalar-relation-filter.input';
import { QuestScalarRelationFilter } from '../quest/quest-scalar-relation-filter.input';

@InputType()
export class QuestResultWhereUniqueInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => QuestResultUserIdQuestIdCompoundUniqueInput, {nullable:true})
    userId_questId?: QuestResultUserIdQuestIdCompoundUniqueInput;

    @Field(() => [QuestResultWhereInput], {nullable:true})
    AND?: Array<QuestResultWhereInput>;

    @Field(() => [QuestResultWhereInput], {nullable:true})
    OR?: Array<QuestResultWhereInput>;

    @Field(() => [QuestResultWhereInput], {nullable:true})
    NOT?: Array<QuestResultWhereInput>;

    @Field(() => StringFilter, {nullable:true})
    userId?: StringFilter;

    @Field(() => StringFilter, {nullable:true})
    questId?: StringFilter;

    @Field(() => IntFilter, {nullable:true})
    score?: IntFilter;

    @Field(() => DateTimeFilter, {nullable:true})
    completedAt?: DateTimeFilter;

    @Field(() => UserScalarRelationFilter, {nullable:true})
    user?: UserScalarRelationFilter;

    @Field(() => QuestScalarRelationFilter, {nullable:true})
    quest?: QuestScalarRelationFilter;
}
