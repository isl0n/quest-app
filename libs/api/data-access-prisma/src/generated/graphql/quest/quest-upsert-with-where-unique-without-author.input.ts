import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestWhereUniqueInput } from './quest-where-unique.input';
import { Type } from 'class-transformer';
import { QuestUpdateWithoutAuthorInput } from './quest-update-without-author.input';
import { QuestCreateWithoutAuthorInput } from './quest-create-without-author.input';

@InputType()
export class QuestUpsertWithWhereUniqueWithoutAuthorInput {

    @Field(() => QuestWhereUniqueInput, {nullable:false})
    @Type(() => QuestWhereUniqueInput)
    where!: Prisma.AtLeast<QuestWhereUniqueInput, 'id' | 'title'>;

    @Field(() => QuestUpdateWithoutAuthorInput, {nullable:false})
    @Type(() => QuestUpdateWithoutAuthorInput)
    update!: QuestUpdateWithoutAuthorInput;

    @Field(() => QuestCreateWithoutAuthorInput, {nullable:false})
    @Type(() => QuestCreateWithoutAuthorInput)
    create!: QuestCreateWithoutAuthorInput;
}
