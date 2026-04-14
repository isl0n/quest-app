import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { ID } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { User } from '../user/user.model';
import { Quest } from '../quest/quest.model';

@ObjectType()
export class QuestResultArchive {

    @Field(() => ID, {nullable:false})
    id!: string;

    @Field(() => String, {nullable:false})
    userId!: string;

    @Field(() => String, {nullable:false})
    questId!: string;

    @Field(() => Int, {nullable:false})
    score!: number;

    @Field(() => Date, {nullable:false})
    completedAt!: Date;

    @Field(() => Date, {nullable:false})
    archivedAt!: Date;

    @Field(() => String, {nullable:true})
    archivedById!: string | null;

    @Field(() => String, {nullable:true})
    reason!: string | null;

    @Field(() => User, {nullable:false})
    user?: User;

    @Field(() => Quest, {nullable:false})
    quest?: Quest;

    @Field(() => User, {nullable:true})
    archivedBy?: User | null;
}
