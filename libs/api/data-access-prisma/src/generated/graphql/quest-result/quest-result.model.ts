import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { ID } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { User } from '../user/user.model';
import { Quest } from '../quest/quest.model';

@ObjectType()
export class QuestResult {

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

    @Field(() => User, {nullable:false})
    user?: User;

    @Field(() => Quest, {nullable:false})
    quest?: Quest;
}
