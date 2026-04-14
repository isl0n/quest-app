import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultCreateManyUserInput } from './quest-result-create-many-user.input';
import { Type } from 'class-transformer';

@InputType()
export class QuestResultCreateManyUserInputEnvelope {

    @Field(() => [QuestResultCreateManyUserInput], {nullable:false})
    @Type(() => QuestResultCreateManyUserInput)
    data!: Array<QuestResultCreateManyUserInput>;

    @Field(() => Boolean, {nullable:true})
    skipDuplicates?: boolean;
}
