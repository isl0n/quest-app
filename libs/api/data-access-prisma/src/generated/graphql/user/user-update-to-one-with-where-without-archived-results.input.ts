import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserWhereInput } from './user-where.input';
import { Type } from 'class-transformer';
import { UserUpdateWithoutArchivedResultsInput } from './user-update-without-archived-results.input';

@InputType()
export class UserUpdateToOneWithWhereWithoutArchivedResultsInput {

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    where?: UserWhereInput;

    @Field(() => UserUpdateWithoutArchivedResultsInput, {nullable:false})
    @Type(() => UserUpdateWithoutArchivedResultsInput)
    data!: UserUpdateWithoutArchivedResultsInput;
}
