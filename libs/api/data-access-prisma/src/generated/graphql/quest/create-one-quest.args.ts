import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestCreateInput } from './quest-create.input';
import { Type } from 'class-transformer';

@ArgsType()
export class CreateOneQuestArgs {

    @Field(() => QuestCreateInput, {nullable:false})
    @Type(() => QuestCreateInput)
    data!: QuestCreateInput;
}
