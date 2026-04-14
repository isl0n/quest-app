import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestScalarWhereInput } from './quest-scalar-where.input';
import { Type } from 'class-transformer';
import { QuestUpdateManyMutationInput } from './quest-update-many-mutation.input';

@InputType()
export class QuestUpdateManyWithWhereWithoutAuthorInput {

    @Field(() => QuestScalarWhereInput, {nullable:false})
    @Type(() => QuestScalarWhereInput)
    where!: QuestScalarWhereInput;

    @Field(() => QuestUpdateManyMutationInput, {nullable:false})
    @Type(() => QuestUpdateManyMutationInput)
    data!: QuestUpdateManyMutationInput;
}
