import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestResultArchiveCreateManyInput } from './quest-result-archive-create-many.input';
import { Type } from 'class-transformer';

@ArgsType()
export class CreateManyQuestResultArchiveArgs {

    @Field(() => [QuestResultArchiveCreateManyInput], {nullable:false})
    @Type(() => QuestResultArchiveCreateManyInput)
    data!: Array<QuestResultArchiveCreateManyInput>;

    @Field(() => Boolean, {nullable:true})
    skipDuplicates?: boolean;
}
