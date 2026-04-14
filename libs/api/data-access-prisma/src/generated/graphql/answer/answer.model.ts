import { Field } from '@nestjs/graphql';
import { ObjectType } from '@nestjs/graphql';
import { ID } from '@nestjs/graphql';
import { Question } from '../question/question.model';

@ObjectType()
export class Answer {

    @Field(() => ID, {nullable:false})
    id!: string;

    @Field(() => String, {nullable:false})
    text!: string;

    @Field(() => String, {nullable:false})
    questionId!: string;

    @Field(() => Boolean, {defaultValue:false,nullable:false})
    isCorrect!: boolean;

    @Field(() => Question, {nullable:false})
    question?: Question;
}
