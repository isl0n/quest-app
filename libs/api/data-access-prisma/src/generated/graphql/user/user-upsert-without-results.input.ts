import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserUpdateWithoutResultsInput } from './user-update-without-results.input';
import { Type } from 'class-transformer';
import { UserCreateWithoutResultsInput } from './user-create-without-results.input';
import { UserWhereInput } from './user-where.input';

@InputType()
export class UserUpsertWithoutResultsInput {

    @Field(() => UserUpdateWithoutResultsInput, {nullable:false})
    @Type(() => UserUpdateWithoutResultsInput)
    update!: UserUpdateWithoutResultsInput;

    @Field(() => UserCreateWithoutResultsInput, {nullable:false})
    @Type(() => UserCreateWithoutResultsInput)
    create!: UserCreateWithoutResultsInput;

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    where?: UserWhereInput;
}
