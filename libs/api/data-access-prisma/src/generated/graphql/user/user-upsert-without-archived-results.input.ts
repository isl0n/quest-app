import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserUpdateWithoutArchivedResultsInput } from './user-update-without-archived-results.input';
import { Type } from 'class-transformer';
import { UserCreateWithoutArchivedResultsInput } from './user-create-without-archived-results.input';
import { UserWhereInput } from './user-where.input';

@InputType()
export class UserUpsertWithoutArchivedResultsInput {

    @Field(() => UserUpdateWithoutArchivedResultsInput, {nullable:false})
    @Type(() => UserUpdateWithoutArchivedResultsInput)
    update!: UserUpdateWithoutArchivedResultsInput;

    @Field(() => UserCreateWithoutArchivedResultsInput, {nullable:false})
    @Type(() => UserCreateWithoutArchivedResultsInput)
    create!: UserCreateWithoutArchivedResultsInput;

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    where?: UserWhereInput;
}
