import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestCreateWithoutResultArchiveInput } from './quest-create-without-result-archive.input';
import { Type } from 'class-transformer';
import { QuestCreateOrConnectWithoutResultArchiveInput } from './quest-create-or-connect-without-result-archive.input';
import { QuestUpsertWithoutResultArchiveInput } from './quest-upsert-without-result-archive.input';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';
import { QuestUpdateToOneWithWhereWithoutResultArchiveInput } from './quest-update-to-one-with-where-without-result-archive.input';

@InputType()
export class QuestUpdateOneRequiredWithoutResultArchiveNestedInput {

    @Field(() => QuestCreateWithoutResultArchiveInput, {nullable:true})
    @Type(() => QuestCreateWithoutResultArchiveInput)
    create?: QuestCreateWithoutResultArchiveInput;

    @Field(() => QuestCreateOrConnectWithoutResultArchiveInput, {nullable:true})
    @Type(() => QuestCreateOrConnectWithoutResultArchiveInput)
    connectOrCreate?: QuestCreateOrConnectWithoutResultArchiveInput;

    @Field(() => QuestUpsertWithoutResultArchiveInput, {nullable:true})
    @Type(() => QuestUpsertWithoutResultArchiveInput)
    upsert?: QuestUpsertWithoutResultArchiveInput;

    @Field(() => QuestWhereUniqueInput, {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    connect?: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;

    @Field(() => QuestUpdateToOneWithWhereWithoutResultArchiveInput, {nullable:true})
    @Type(() => QuestUpdateToOneWithWhereWithoutResultArchiveInput)
    update?: QuestUpdateToOneWithWhereWithoutResultArchiveInput;
}
