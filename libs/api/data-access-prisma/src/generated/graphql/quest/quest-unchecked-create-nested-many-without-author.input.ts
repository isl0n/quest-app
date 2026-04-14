import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestCreateWithoutAuthorInput } from './quest-create-without-author.input';
import { Type } from 'class-transformer';
import { QuestCreateOrConnectWithoutAuthorInput } from './quest-create-or-connect-without-author.input';
import { QuestCreateManyAuthorInputEnvelope } from './quest-create-many-author-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';

@InputType()
export class QuestUncheckedCreateNestedManyWithoutAuthorInput {

    @Field(() => [QuestCreateWithoutAuthorInput], {nullable:true})
    @Type(() => QuestCreateWithoutAuthorInput)
    create?: Array<QuestCreateWithoutAuthorInput>;

    @Field(() => [QuestCreateOrConnectWithoutAuthorInput], {nullable:true})
    @Type(() => QuestCreateOrConnectWithoutAuthorInput)
    connectOrCreate?: Array<QuestCreateOrConnectWithoutAuthorInput>;

    @Field(() => QuestCreateManyAuthorInputEnvelope, {nullable:true})
    @Type(() => QuestCreateManyAuthorInputEnvelope)
    createMany?: QuestCreateManyAuthorInputEnvelope;

    @Field(() => [QuestWhereUniqueInput], {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>>;
}
