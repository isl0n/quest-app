import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveCreateWithoutUserInput } from './quest-result-archive-create-without-user.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveCreateOrConnectWithoutUserInput } from './quest-result-archive-create-or-connect-without-user.input';
import { QuestResultArchiveCreateManyUserInputEnvelope } from './quest-result-archive-create-many-user-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';

@InputType()
export class QuestResultArchiveUncheckedCreateNestedManyWithoutUserInput {

    @Field(() => [QuestResultArchiveCreateWithoutUserInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateWithoutUserInput)
    create?: Array<QuestResultArchiveCreateWithoutUserInput>;

    @Field(() => [QuestResultArchiveCreateOrConnectWithoutUserInput], {nullable:true})
    @Type(() => QuestResultArchiveCreateOrConnectWithoutUserInput)
    connectOrCreate?: Array<QuestResultArchiveCreateOrConnectWithoutUserInput>;

    @Field(() => QuestResultArchiveCreateManyUserInputEnvelope, {nullable:true})
    @Type(() => QuestResultArchiveCreateManyUserInputEnvelope)
    createMany?: QuestResultArchiveCreateManyUserInputEnvelope;

    @Field(() => [QuestResultArchiveWhereUniqueInput], {nullable:true})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>>;
}
