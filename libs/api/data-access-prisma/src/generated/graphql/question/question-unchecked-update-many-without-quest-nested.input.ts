import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestionCreateWithoutQuestInput } from './question-create-without-quest.input';
import { Type } from 'class-transformer';
import { QuestionCreateOrConnectWithoutQuestInput } from './question-create-or-connect-without-quest.input';
import { QuestionUpsertWithWhereUniqueWithoutQuestInput } from './question-upsert-with-where-unique-without-quest.input';
import { QuestionCreateManyQuestInputEnvelope } from './question-create-many-quest-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestionWhereUniqueInput } from './question-where-unique.input';
import { QuestionUpdateWithWhereUniqueWithoutQuestInput } from './question-update-with-where-unique-without-quest.input';
import { QuestionUpdateManyWithWhereWithoutQuestInput } from './question-update-many-with-where-without-quest.input';
import { QuestionScalarWhereInput } from './question-scalar-where.input';

@InputType()
export class QuestionUncheckedUpdateManyWithoutQuestNestedInput {

    @Field(() => [QuestionCreateWithoutQuestInput], {nullable:true})
    @Type(() => QuestionCreateWithoutQuestInput)
    create?: Array<QuestionCreateWithoutQuestInput>;

    @Field(() => [QuestionCreateOrConnectWithoutQuestInput], {nullable:true})
    @Type(() => QuestionCreateOrConnectWithoutQuestInput)
    connectOrCreate?: Array<QuestionCreateOrConnectWithoutQuestInput>;

    @Field(() => [QuestionUpsertWithWhereUniqueWithoutQuestInput], {nullable:true})
    @Type(() => QuestionUpsertWithWhereUniqueWithoutQuestInput)
    upsert?: Array<QuestionUpsertWithWhereUniqueWithoutQuestInput>;

    @Field(() => QuestionCreateManyQuestInputEnvelope, {nullable:true})
    @Type(() => QuestionCreateManyQuestInputEnvelope)
    createMany?: QuestionCreateManyQuestInputEnvelope;

    @Field(() => [QuestionWhereUniqueInput], {nullable:true})
    @Type(() => QuestionWhereUniqueInput)
    set?: Array<Prisma.AtLeast<QuestionWhereUniqueInput, 'id' | 'questId_order'>>;

    @Field(() => [QuestionWhereUniqueInput], {nullable:true})
    @Type(() => QuestionWhereUniqueInput)
    disconnect?: Array<Prisma.AtLeast<QuestionWhereUniqueInput, 'id' | 'questId_order'>>;

    @Field(() => [QuestionWhereUniqueInput], {nullable:true})
    @Type(() => QuestionWhereUniqueInput)
    delete?: Array<Prisma.AtLeast<QuestionWhereUniqueInput, 'id' | 'questId_order'>>;

    @Field(() => [QuestionWhereUniqueInput], {nullable:true})
    @Type(() => QuestionWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestionWhereUniqueInput, 'id' | 'questId_order'>>;

    @Field(() => [QuestionUpdateWithWhereUniqueWithoutQuestInput], {nullable:true})
    @Type(() => QuestionUpdateWithWhereUniqueWithoutQuestInput)
    update?: Array<QuestionUpdateWithWhereUniqueWithoutQuestInput>;

    @Field(() => [QuestionUpdateManyWithWhereWithoutQuestInput], {nullable:true})
    @Type(() => QuestionUpdateManyWithWhereWithoutQuestInput)
    updateMany?: Array<QuestionUpdateManyWithWhereWithoutQuestInput>;

    @Field(() => [QuestionScalarWhereInput], {nullable:true})
    @Type(() => QuestionScalarWhereInput)
    deleteMany?: Array<QuestionScalarWhereInput>;
}
