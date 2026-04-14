import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestCreateWithoutQuestionsInput } from './quest-create-without-questions.input';
import { Type } from 'class-transformer';
import { QuestCreateOrConnectWithoutQuestionsInput } from './quest-create-or-connect-without-questions.input';
import { QuestUpsertWithoutQuestionsInput } from './quest-upsert-without-questions.input';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';
import { QuestUpdateToOneWithWhereWithoutQuestionsInput } from './quest-update-to-one-with-where-without-questions.input';

@InputType()
export class QuestUpdateOneRequiredWithoutQuestionsNestedInput {

    @Field(() => QuestCreateWithoutQuestionsInput, {nullable:true})
    @Type(() => QuestCreateWithoutQuestionsInput)
    create?: QuestCreateWithoutQuestionsInput;

    @Field(() => QuestCreateOrConnectWithoutQuestionsInput, {nullable:true})
    @Type(() => QuestCreateOrConnectWithoutQuestionsInput)
    connectOrCreate?: QuestCreateOrConnectWithoutQuestionsInput;

    @Field(() => QuestUpsertWithoutQuestionsInput, {nullable:true})
    @Type(() => QuestUpsertWithoutQuestionsInput)
    upsert?: QuestUpsertWithoutQuestionsInput;

    @Field(() => QuestWhereUniqueInput, {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    connect?: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;

    @Field(() => QuestUpdateToOneWithWhereWithoutQuestionsInput, {nullable:true})
    @Type(() => QuestUpdateToOneWithWhereWithoutQuestionsInput)
    update?: QuestUpdateToOneWithWhereWithoutQuestionsInput;
}
