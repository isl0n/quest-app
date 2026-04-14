import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestCreateWithoutResultsInput } from './quest-create-without-results.input';
import { Type } from 'class-transformer';
import { QuestCreateOrConnectWithoutResultsInput } from './quest-create-or-connect-without-results.input';
import { QuestUpsertWithoutResultsInput } from './quest-upsert-without-results.input';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';
import { QuestUpdateToOneWithWhereWithoutResultsInput } from './quest-update-to-one-with-where-without-results.input';

@InputType()
export class QuestUpdateOneRequiredWithoutResultsNestedInput {

    @Field(() => QuestCreateWithoutResultsInput, {nullable:true})
    @Type(() => QuestCreateWithoutResultsInput)
    create?: QuestCreateWithoutResultsInput;

    @Field(() => QuestCreateOrConnectWithoutResultsInput, {nullable:true})
    @Type(() => QuestCreateOrConnectWithoutResultsInput)
    connectOrCreate?: QuestCreateOrConnectWithoutResultsInput;

    @Field(() => QuestUpsertWithoutResultsInput, {nullable:true})
    @Type(() => QuestUpsertWithoutResultsInput)
    upsert?: QuestUpsertWithoutResultsInput;

    @Field(() => QuestWhereUniqueInput, {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    connect?: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;

    @Field(() => QuestUpdateToOneWithWhereWithoutResultsInput, {nullable:true})
    @Type(() => QuestUpdateToOneWithWhereWithoutResultsInput)
    update?: QuestUpdateToOneWithWhereWithoutResultsInput;
}
