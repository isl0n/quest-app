import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveUpdateWithoutUserInput } from './quest-result-archive-update-without-user.input';

@InputType()
export class QuestResultArchiveUpdateWithWhereUniqueWithoutUserInput {

    @Field(() => QuestResultArchiveWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>;

    @Field(() => QuestResultArchiveUpdateWithoutUserInput, {nullable:false})
    @Type(() => QuestResultArchiveUpdateWithoutUserInput)
    data!: QuestResultArchiveUpdateWithoutUserInput;
}
