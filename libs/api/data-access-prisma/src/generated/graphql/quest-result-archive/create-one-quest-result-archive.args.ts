import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultArchiveCreateInput } from './quest-result-archive-create.input';
import { Type } from 'class-transformer';

@ArgsType()
export class CreateOneQuestResultArchiveArgs {

    @Field(() => QuestResultArchiveCreateInput, {nullable:false})
    @Type(() => QuestResultArchiveCreateInput)
    data!: QuestResultArchiveCreateInput;
}
