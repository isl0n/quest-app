import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestCreateWithoutQuestionsInput } from './quest-create-without-questions.input';
import { Type } from 'class-transformer';
import { QuestCreateOrConnectWithoutQuestionsInput } from './quest-create-or-connect-without-questions.input';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';

@InputType()
export class QuestCreateNestedOneWithoutQuestionsInput {

    @Field(() => QuestCreateWithoutQuestionsInput, {nullable:true})
    @Type(() => QuestCreateWithoutQuestionsInput)
    create?: QuestCreateWithoutQuestionsInput;

    @Field(() => QuestCreateOrConnectWithoutQuestionsInput, {nullable:true})
    @Type(() => QuestCreateOrConnectWithoutQuestionsInput)
    connectOrCreate?: QuestCreateOrConnectWithoutQuestionsInput;

    @Field(() => QuestWhereUniqueInput, {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    connect?: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;
}
