import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { QuestCreateManyInput } from './quest-create-many.input';
import { Type } from 'class-transformer';

@ArgsType()
export class CreateManyQuestArgs {

    @Field(() => [QuestCreateManyInput], {nullable:false})
    @Type(() => QuestCreateManyInput)
    data!: Array<QuestCreateManyInput>;

    @Field(() => Boolean, {nullable:true})
    skipDuplicates?: boolean;
}
