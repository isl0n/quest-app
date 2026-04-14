import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Int } from '@nestjs/graphql';
import { QuestCreateNestedOneWithoutResultArchiveInput } from '../quest/quest-create-nested-one-without-result-archive.input';
import { UserCreateNestedOneWithoutArchivedResultsInput } from '../user/user-create-nested-one-without-archived-results.input';

@InputType()
export class QuestResultArchiveCreateWithoutUserInput {

    @Field(() => String, {nullable:true})
    id?: string;

    @Field(() => Int, {nullable:false})
    score!: number;

    @Field(() => Date, {nullable:false})
    completedAt!: Date | string;

    @Field(() => Date, {nullable:true})
    archivedAt?: Date | string;

    @Field(() => String, {nullable:true})
    reason?: string;

    @Field(() => QuestCreateNestedOneWithoutResultArchiveInput, {nullable:false})
    quest!: QuestCreateNestedOneWithoutResultArchiveInput;

    @Field(() => UserCreateNestedOneWithoutArchivedResultsInput, {nullable:true})
    archivedBy?: UserCreateNestedOneWithoutArchivedResultsInput;
}
