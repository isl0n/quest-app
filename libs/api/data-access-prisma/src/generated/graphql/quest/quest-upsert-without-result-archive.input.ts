import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestUpdateWithoutResultArchiveInput } from './quest-update-without-result-archive.input';
import { Type } from 'class-transformer';
import { QuestCreateWithoutResultArchiveInput } from './quest-create-without-result-archive.input';
import { QuestWhereInput } from './quest-where.input';

@InputType()
export class QuestUpsertWithoutResultArchiveInput {

    @Field(() => QuestUpdateWithoutResultArchiveInput, {nullable:false})
    @Type(() => QuestUpdateWithoutResultArchiveInput)
    update!: QuestUpdateWithoutResultArchiveInput;

    @Field(() => QuestCreateWithoutResultArchiveInput, {nullable:false})
    @Type(() => QuestCreateWithoutResultArchiveInput)
    create!: QuestCreateWithoutResultArchiveInput;

    @Field(() => QuestWhereInput, {nullable:true})
    @Type(() => QuestWhereInput)
    where?: QuestWhereInput;
}
