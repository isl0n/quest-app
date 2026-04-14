import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultCreateWithoutUserInput } from './quest-result-create-without-user.input';
import { Type } from 'class-transformer';
import { QuestResultCreateOrConnectWithoutUserInput } from './quest-result-create-or-connect-without-user.input';
import { QuestResultCreateManyUserInputEnvelope } from './quest-result-create-many-user-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';

@InputType()
export class QuestResultUncheckedCreateNestedManyWithoutUserInput {

    @Field(() => [QuestResultCreateWithoutUserInput], {nullable:true})
    @Type(() => QuestResultCreateWithoutUserInput)
    create?: Array<QuestResultCreateWithoutUserInput>;

    @Field(() => [QuestResultCreateOrConnectWithoutUserInput], {nullable:true})
    @Type(() => QuestResultCreateOrConnectWithoutUserInput)
    connectOrCreate?: Array<QuestResultCreateOrConnectWithoutUserInput>;

    @Field(() => QuestResultCreateManyUserInputEnvelope, {nullable:true})
    @Type(() => QuestResultCreateManyUserInputEnvelope)
    createMany?: QuestResultCreateManyUserInputEnvelope;

    @Field(() => [QuestResultWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>>;
}
