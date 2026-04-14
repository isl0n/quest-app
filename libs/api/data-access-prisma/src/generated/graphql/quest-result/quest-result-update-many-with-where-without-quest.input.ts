import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultScalarWhereInput } from './quest-result-scalar-where.input';
import { Type } from 'class-transformer';
import { QuestResultUpdateManyMutationInput } from './quest-result-update-many-mutation.input';

@InputType()
export class QuestResultUpdateManyWithWhereWithoutQuestInput {

    @Field(() => QuestResultScalarWhereInput, {nullable:false})
    @Type(() => QuestResultScalarWhereInput)
    where!: QuestResultScalarWhereInput;

    @Field(() => QuestResultUpdateManyMutationInput, {nullable:false})
    @Type(() => QuestResultUpdateManyMutationInput)
    data!: QuestResultUpdateManyMutationInput;
}
