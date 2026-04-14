import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestionCreateWithoutQuestInput } from './question-create-without-quest.input';
import { Type } from 'class-transformer';
import { QuestionCreateOrConnectWithoutQuestInput } from './question-create-or-connect-without-quest.input';
import { QuestionCreateManyQuestInputEnvelope } from './question-create-many-quest-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestionWhereUniqueInput } from './question-where-unique.input';

@InputType()
export class QuestionUncheckedCreateNestedManyWithoutQuestInput {

    @Field(() => [QuestionCreateWithoutQuestInput], {nullable:true})
    @Type(() => QuestionCreateWithoutQuestInput)
    create?: Array<QuestionCreateWithoutQuestInput>;

    @Field(() => [QuestionCreateOrConnectWithoutQuestInput], {nullable:true})
    @Type(() => QuestionCreateOrConnectWithoutQuestInput)
    connectOrCreate?: Array<QuestionCreateOrConnectWithoutQuestInput>;

    @Field(() => QuestionCreateManyQuestInputEnvelope, {nullable:true})
    @Type(() => QuestionCreateManyQuestInputEnvelope)
    createMany?: QuestionCreateManyQuestInputEnvelope;

    @Field(() => [QuestionWhereUniqueInput], {nullable:true})
    @Type(() => QuestionWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestionWhereUniqueInput, 'id' | 'questId_order'>>;
}
