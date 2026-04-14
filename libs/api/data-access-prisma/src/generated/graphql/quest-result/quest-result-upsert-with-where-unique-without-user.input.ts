import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultUpdateWithoutUserInput } from './quest-result-update-without-user.input';
import { QuestResultCreateWithoutUserInput } from './quest-result-create-without-user.input';

@InputType()
export class QuestResultUpsertWithWhereUniqueWithoutUserInput {

    @Field(() => QuestResultWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>;

    @Field(() => QuestResultUpdateWithoutUserInput, {nullable:false})
    @Type(() => QuestResultUpdateWithoutUserInput)
    update!: QuestResultUpdateWithoutUserInput;

    @Field(() => QuestResultCreateWithoutUserInput, {nullable:false})
    @Type(() => QuestResultCreateWithoutUserInput)
    create!: QuestResultCreateWithoutUserInput;
}
