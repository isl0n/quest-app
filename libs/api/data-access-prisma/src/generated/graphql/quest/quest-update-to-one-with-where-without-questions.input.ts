import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestWhereInput } from './quest-where.input';
import { Type } from 'class-transformer';
import { QuestUpdateWithoutQuestionsInput } from './quest-update-without-questions.input';

@InputType()
export class QuestUpdateToOneWithWhereWithoutQuestionsInput {

    @Field(() => QuestWhereInput, {nullable:true})
    @Type(() => QuestWhereInput)
    where?: QuestWhereInput;

    @Field(() => QuestUpdateWithoutQuestionsInput, {nullable:false})
    @Type(() => QuestUpdateWithoutQuestionsInput)
    data!: QuestUpdateWithoutQuestionsInput;
}
