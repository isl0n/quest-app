import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { ID } from '@nestjs/graphql';
import { User } from '../user/user.model';
import { Question } from '../question/question.model';
import { QuestResult } from '../quest-result/quest-result.model';
import { QuestResultArchive } from '../quest-result-archive/quest-result-archive.model';
import { QuestCount } from './quest-count.output';

@ObjectType()
export class Quest {

    @Field(() => ID, {nullable:false})
    id!: string;

    /**
     * Business invariant: quest titles must stay unique without case sensitivity.
     * Current slice intentionally relies on API create/update enforcement; DB-level hardening is tracked separately in docs/development/development-plan.md (5.2.1.1).
     */
    @Field(() => String, {description:'Business invariant: quest titles must stay unique without case sensitivity.\nCurrent slice intentionally relies on API create/update enforcement; DB-level hardening is tracked separately in docs/development/development-plan.md (5.2.1.1).',nullable:false})
    title!: string;

    @Field(() => String, {nullable:false})
    description!: string;

    @Field(() => String, {nullable:false})
    authorId!: string;

    @Field(() => Date, {nullable:false})
    createdAt!: Date;

    @Field(() => Boolean, {defaultValue:true,nullable:false})
    isDraft!: boolean;

    @Field(() => User, {nullable:false})
    author?: User;

    @Field(() => [Question], {nullable:true})
    questions?: Array<Question>;

    @Field(() => [QuestResult], {nullable:true})
    results?: Array<QuestResult>;

    @Field(() => [QuestResultArchive], {nullable:true})
    resultArchive?: Array<QuestResultArchive>;

    @Field(() => QuestCount, {nullable:false})
    _count?: QuestCount;
}
