import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestWhereInput } from './quest-where.input';
import { Type } from 'class-transformer';
import { QuestUpdateWithoutResultArchiveInput } from './quest-update-without-result-archive.input';

@InputType()
export class QuestUpdateToOneWithWhereWithoutResultArchiveInput {

    @Field(() => QuestWhereInput, {nullable:true})
    @Type(() => QuestWhereInput)
    where?: QuestWhereInput;

    @Field(() => QuestUpdateWithoutResultArchiveInput, {nullable:false})
    @Type(() => QuestUpdateWithoutResultArchiveInput)
    data!: QuestUpdateWithoutResultArchiveInput;
}
