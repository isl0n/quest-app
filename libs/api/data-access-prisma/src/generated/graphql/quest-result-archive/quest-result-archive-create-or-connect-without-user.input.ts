import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultArchiveWhereUniqueInput } from './quest-result-archive-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveCreateWithoutUserInput } from './quest-result-archive-create-without-user.input';

@InputType()
export class QuestResultArchiveCreateOrConnectWithoutUserInput {

    @Field(() => QuestResultArchiveWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultArchiveWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultArchiveWhereUniqueInput, 'id'>;

    @Field(() => QuestResultArchiveCreateWithoutUserInput, {nullable:false})
    @Type(() => QuestResultArchiveCreateWithoutUserInput)
    create!: QuestResultArchiveCreateWithoutUserInput;
}
