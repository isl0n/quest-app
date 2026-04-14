import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';

@InputType()
export class QuestionQuestIdOrderCompoundUniqueInput {

    @Field(() => String, {nullable:false})
    questId!: string;

    @Field(() => Int, {nullable:false})
    order!: number;
}
