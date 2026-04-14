import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';

@InputType()
export class AnswerQuestionIdTextCompoundUniqueInput {

    @Field(() => String, {nullable:false})
    questionId!: string;

    @Field(() => String, {nullable:false})
    text!: string;
}
