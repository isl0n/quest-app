import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { UserCredentialsUpdateManyMutationInput } from './user-credentials-update-many-mutation.input';
import { Type } from 'class-transformer';
import { UserCredentialsWhereInput } from './user-credentials-where.input';
import { Int } from '@nestjs/graphql';

@ArgsType()
export class UpdateManyUserCredentialsArgs {

    @Field(() => UserCredentialsUpdateManyMutationInput, {nullable:false})
    @Type(() => UserCredentialsUpdateManyMutationInput)
    data!: UserCredentialsUpdateManyMutationInput;

    @Field(() => UserCredentialsWhereInput, {nullable:true})
    @Type(() => UserCredentialsWhereInput)
    where?: UserCredentialsWhereInput;

    @Field(() => Int, {nullable:true})
    limit?: number;
}
