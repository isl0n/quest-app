import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestWhereInput } from './quest-where.input';
import { Type } from 'class-transformer';
import { QuestUpdateWithoutResultsInput } from './quest-update-without-results.input';

@InputType()
export class QuestUpdateToOneWithWhereWithoutResultsInput {

    @Field(() => QuestWhereInput, {nullable:true})
    @Type(() => QuestWhereInput)
    where?: QuestWhereInput;

    @Field(() => QuestUpdateWithoutResultsInput, {nullable:false})
    @Type(() => QuestUpdateWithoutResultsInput)
    data!: QuestUpdateWithoutResultsInput;
}
