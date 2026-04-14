import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';
import { Type } from 'class-transformer';
import { QuestCreateWithoutResultsInput } from './quest-create-without-results.input';

@InputType()
export class QuestCreateOrConnectWithoutResultsInput {

    @Field(() => QuestWhereUniqueInput, {nullable:false})
    @Type(() => QuestWhereUniqueInput)
    where!: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;

    @Field(() => QuestCreateWithoutResultsInput, {nullable:false})
    @Type(() => QuestCreateWithoutResultsInput)
    create!: QuestCreateWithoutResultsInput;
}
