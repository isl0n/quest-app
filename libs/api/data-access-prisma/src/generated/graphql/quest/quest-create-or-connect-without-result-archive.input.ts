import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';
import { Type } from 'class-transformer';
import { QuestCreateWithoutResultArchiveInput } from './quest-create-without-result-archive.input';

@InputType()
export class QuestCreateOrConnectWithoutResultArchiveInput {

    @Field(() => QuestWhereUniqueInput, {nullable:false})
    @Type(() => QuestWhereUniqueInput)
    where!: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;

    @Field(() => QuestCreateWithoutResultArchiveInput, {nullable:false})
    @Type(() => QuestCreateWithoutResultArchiveInput)
    create!: QuestCreateWithoutResultArchiveInput;
}
