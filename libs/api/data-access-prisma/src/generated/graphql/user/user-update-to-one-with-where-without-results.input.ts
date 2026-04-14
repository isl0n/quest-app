import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserWhereInput } from './user-where.input';
import { Type } from 'class-transformer';
import { UserUpdateWithoutResultsInput } from './user-update-without-results.input';

@InputType()
export class UserUpdateToOneWithWhereWithoutResultsInput {

    @Field(() => UserWhereInput, {nullable:true})
    @Type(() => UserWhereInput)
    where?: UserWhereInput;

    @Field(() => UserUpdateWithoutResultsInput, {nullable:false})
    @Type(() => UserUpdateWithoutResultsInput)
    data!: UserUpdateWithoutResultsInput;
}
