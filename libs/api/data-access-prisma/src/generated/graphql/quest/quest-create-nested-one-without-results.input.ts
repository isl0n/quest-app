import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestCreateWithoutResultsInput } from './quest-create-without-results.input';
import { Type } from 'class-transformer';
import { QuestCreateOrConnectWithoutResultsInput } from './quest-create-or-connect-without-results.input';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';

@InputType()
export class QuestCreateNestedOneWithoutResultsInput {

    @Field(() => QuestCreateWithoutResultsInput, {nullable:true})
    @Type(() => QuestCreateWithoutResultsInput)
    create?: QuestCreateWithoutResultsInput;

    @Field(() => QuestCreateOrConnectWithoutResultsInput, {nullable:true})
    @Type(() => QuestCreateOrConnectWithoutResultsInput)
    connectOrCreate?: QuestCreateOrConnectWithoutResultsInput;

    @Field(() => QuestWhereUniqueInput, {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    connect?: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;
}
