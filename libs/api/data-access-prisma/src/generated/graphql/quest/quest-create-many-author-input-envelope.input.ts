import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestCreateManyAuthorInput } from './quest-create-many-author.input';
import { Type } from 'class-transformer';

@InputType()
export class QuestCreateManyAuthorInputEnvelope {

    @Field(() => [QuestCreateManyAuthorInput], {nullable:false})
    @Type(() => QuestCreateManyAuthorInput)
    data!: Array<QuestCreateManyAuthorInput>;

    @Field(() => Boolean, {nullable:true})
    skipDuplicates?: boolean;
}
