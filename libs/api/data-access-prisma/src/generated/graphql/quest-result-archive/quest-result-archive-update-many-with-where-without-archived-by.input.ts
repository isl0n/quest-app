import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { QuestResultArchiveScalarWhereInput } from './quest-result-archive-scalar-where.input';
import { Type } from 'class-transformer';
import { QuestResultArchiveUpdateManyMutationInput } from './quest-result-archive-update-many-mutation.input';

@InputType()
export class QuestResultArchiveUpdateManyWithWhereWithoutArchivedByInput {

    @Field(() => QuestResultArchiveScalarWhereInput, {nullable:false})
    @Type(() => QuestResultArchiveScalarWhereInput)
    where!: QuestResultArchiveScalarWhereInput;

    @Field(() => QuestResultArchiveUpdateManyMutationInput, {nullable:false})
    @Type(() => QuestResultArchiveUpdateManyMutationInput)
    data!: QuestResultArchiveUpdateManyMutationInput;
}
