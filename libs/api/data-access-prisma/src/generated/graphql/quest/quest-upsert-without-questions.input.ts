import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestUpdateWithoutQuestionsInput } from './quest-update-without-questions.input';
import { Type } from 'class-transformer';
import { QuestCreateWithoutQuestionsInput } from './quest-create-without-questions.input';
import { QuestWhereInput } from './quest-where.input';

@InputType()
export class QuestUpsertWithoutQuestionsInput {

    @Field(() => QuestUpdateWithoutQuestionsInput, {nullable:false})
    @Type(() => QuestUpdateWithoutQuestionsInput)
    update!: QuestUpdateWithoutQuestionsInput;

    @Field(() => QuestCreateWithoutQuestionsInput, {nullable:false})
    @Type(() => QuestCreateWithoutQuestionsInput)
    create!: QuestCreateWithoutQuestionsInput;

    @Field(() => QuestWhereInput, {nullable:true})
    @Type(() => QuestWhereInput)
    where?: QuestWhereInput;
}
