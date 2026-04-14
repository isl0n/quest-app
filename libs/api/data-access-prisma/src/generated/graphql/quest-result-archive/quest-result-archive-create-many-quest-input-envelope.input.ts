import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveCreateManyQuestInput } from './quest-result-archive-create-many-quest.input';
import { Type } from 'class-transformer';

@InputType()
export class QuestResultArchiveCreateManyQuestInputEnvelope {

    @Field(() => [QuestResultArchiveCreateManyQuestInput], {nullable:false})
    @Type(() => QuestResultArchiveCreateManyQuestInput)
    data!: Array<QuestResultArchiveCreateManyQuestInput>;

    @Field(() => Boolean, {nullable:true})
    skipDuplicates?: boolean;
}
