import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestCreateWithoutAuthorInput } from './quest-create-without-author.input';
import { Type } from 'class-transformer';
import { QuestCreateOrConnectWithoutAuthorInput } from './quest-create-or-connect-without-author.input';
import { QuestUpsertWithWhereUniqueWithoutAuthorInput } from './quest-upsert-with-where-unique-without-author.input';
import { QuestCreateManyAuthorInputEnvelope } from './quest-create-many-author-input-envelope.input';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';
import { QuestUpdateWithWhereUniqueWithoutAuthorInput } from './quest-update-with-where-unique-without-author.input';
import { QuestUpdateManyWithWhereWithoutAuthorInput } from './quest-update-many-with-where-without-author.input';
import { QuestScalarWhereInput } from './quest-scalar-where.input';

@InputType()
export class QuestUncheckedUpdateManyWithoutAuthorNestedInput {

    @Field(() => [QuestCreateWithoutAuthorInput], {nullable:true})
    @Type(() => QuestCreateWithoutAuthorInput)
    create?: Array<QuestCreateWithoutAuthorInput>;

    @Field(() => [QuestCreateOrConnectWithoutAuthorInput], {nullable:true})
    @Type(() => QuestCreateOrConnectWithoutAuthorInput)
    connectOrCreate?: Array<QuestCreateOrConnectWithoutAuthorInput>;

    @Field(() => [QuestUpsertWithWhereUniqueWithoutAuthorInput], {nullable:true})
    @Type(() => QuestUpsertWithWhereUniqueWithoutAuthorInput)
    upsert?: Array<QuestUpsertWithWhereUniqueWithoutAuthorInput>;

    @Field(() => QuestCreateManyAuthorInputEnvelope, {nullable:true})
    @Type(() => QuestCreateManyAuthorInputEnvelope)
    createMany?: QuestCreateManyAuthorInputEnvelope;

    @Field(() => [QuestWhereUniqueInput], {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    set?: Array<Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>>;

    @Field(() => [QuestWhereUniqueInput], {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    disconnect?: Array<Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>>;

    @Field(() => [QuestWhereUniqueInput], {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    delete?: Array<Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>>;

    @Field(() => [QuestWhereUniqueInput], {nullable:true})
    @Type(() => QuestWhereUniqueInput)
    connect?: Array<Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>>;

    @Field(() => [QuestUpdateWithWhereUniqueWithoutAuthorInput], {nullable:true})
    @Type(() => QuestUpdateWithWhereUniqueWithoutAuthorInput)
    update?: Array<QuestUpdateWithWhereUniqueWithoutAuthorInput>;

    @Field(() => [QuestUpdateManyWithWhereWithoutAuthorInput], {nullable:true})
    @Type(() => QuestUpdateManyWithWhereWithoutAuthorInput)
    updateMany?: Array<QuestUpdateManyWithWhereWithoutAuthorInput>;

    @Field(() => [QuestScalarWhereInput], {nullable:true})
    @Type(() => QuestScalarWhereInput)
    deleteMany?: Array<QuestScalarWhereInput>;
}
