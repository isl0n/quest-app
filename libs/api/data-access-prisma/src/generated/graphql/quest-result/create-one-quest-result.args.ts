import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultCreateInput } from './quest-result-create.input';
import { Type } from 'class-transformer';

@ArgsType()
export class CreateOneQuestResultArgs {

    @Field(() => QuestResultCreateInput, {nullable:false})
    @Type(() => QuestResultCreateInput)
    data!: QuestResultCreateInput;
}
