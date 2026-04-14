import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { ID } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { Quest } from '../quest/quest.model';
import { Answer } from '../answer/answer.model';
import { QuestionCount } from './question-count.output';

@ObjectType()
export class Question {

    @Field(() => ID, {nullable:false})
    id!: string;

    @Field(() => String, {nullable:false})
    text!: string;

    @Field(() => String, {nullable:false})
    questId!: string;

    @Field(() => Int, {nullable:false})
    order!: number;

    @Field(() => Quest, {nullable:false})
    quest?: Quest;

    @Field(() => [Answer], {nullable:true})
    answers?: Array<Answer>;

    @Field(() => QuestionCount, {nullable:false})
    _count?: QuestionCount;
}
