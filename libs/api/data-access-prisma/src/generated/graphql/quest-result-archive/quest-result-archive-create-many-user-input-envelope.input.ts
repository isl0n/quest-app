import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveCreateManyUserInput } from './quest-result-archive-create-many-user.input';
import { Type } from 'class-transformer';

@InputType()
export class QuestResultArchiveCreateManyUserInputEnvelope {

    @Field(() => [QuestResultArchiveCreateManyUserInput], {nullable:false})
    @Type(() => QuestResultArchiveCreateManyUserInput)
    data!: Array<QuestResultArchiveCreateManyUserInput>;

    @Field(() => Boolean, {nullable:true})
    skipDuplicates?: boolean;
}
