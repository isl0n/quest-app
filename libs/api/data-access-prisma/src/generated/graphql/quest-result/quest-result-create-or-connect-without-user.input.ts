import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { QuestResultWhereUniqueInput } from './quest-result-where-unique.input';
import { Type } from 'class-transformer';
import { QuestResultCreateWithoutUserInput } from './quest-result-create-without-user.input';

@InputType()
export class QuestResultCreateOrConnectWithoutUserInput {

    @Field(() => QuestResultWhereUniqueInput, {nullable:false})
    @Type(() => QuestResultWhereUniqueInput)
    where!: Prisma.AtLeast<QuestResultWhereUniqueInput, 'id' | 'userId_questId'>;

    @Field(() => QuestResultCreateWithoutUserInput, {nullable:false})
    @Type(() => QuestResultCreateWithoutUserInput)
    create!: QuestResultCreateWithoutUserInput;
}
