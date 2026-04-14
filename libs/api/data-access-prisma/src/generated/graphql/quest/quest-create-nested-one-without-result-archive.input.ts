import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestCreateWithoutResultArchiveInput } from './quest-create-without-result-archive.input';
import { Type } from 'class-transformer';
import { QuestCreateOrConnectWithoutResultArchiveInput } from './quest-create-or-connect-without-result-archive.input';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';

@InputType()
export class QuestCreateNestedOneWithoutResultArchiveInput {

    @Field(() => QuestCreateWithoutResultArchiveInput, {nullable:true})
    @Type(() => QuestCreateWithoutResultArchiveInput)
    create?: QuestCreateWithoutResultArchiveInput;

    @Field(() => QuestCreateOrConnectWithoutResultArchiveInput, {nullable:true})
    @Type(() => QuestCreateOrConnectWithoutResultArchiveInput)
    connectOrCreate?: QuestCreateOrConnectWithoutResultArchiveInput;

    @Field(() => QuestWhereUniqueInput, {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    connect?: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;
}
