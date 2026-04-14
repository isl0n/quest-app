import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestUpdateWithoutResultsInput } from './quest-update-without-results.input';
import { Type } from 'class-transformer';
import { QuestCreateWithoutResultsInput } from './quest-create-without-results.input';
import { QuestWhereInput } from './quest-where.input';

@InputType()
export class QuestUpsertWithoutResultsInput {

    @Field(() => QuestUpdateWithoutResultsInput, {nullable:false})
    @Type(() => QuestUpdateWithoutResultsInput)
    update!: QuestUpdateWithoutResultsInput;

    @Field(() => QuestCreateWithoutResultsInput, {nullable:false})
    @Type(() => QuestCreateWithoutResultsInput)
    create!: QuestCreateWithoutResultsInput;

    @Field(() => QuestWhereInput, {nullable:true})
    @Type(() => QuestWhereInput)
    where?: QuestWhereInput;
}
