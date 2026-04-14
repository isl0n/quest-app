import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultCreateManyQuestInput } from './quest-result-create-many-quest.input';
import { Type } from 'class-transformer';

@InputType()
export class QuestResultCreateManyQuestInputEnvelope {

    @Field(() => [QuestResultCreateManyQuestInput], {nullable:false})
    @Type(() => QuestResultCreateManyQuestInput)
    data!: Array<QuestResultCreateManyQuestInput>;

    @Field(() => Boolean, {nullable:true})
    skipDuplicates?: boolean;
}
