import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { UserCredentialsCreateManyInput } from './user-credentials-create-many.input';
import { Type } from 'class-transformer';

@ArgsType()
export class CreateManyUserCredentialsArgs {

    @Field(() => [UserCredentialsCreateManyInput], {nullable:false})
    @Type(() => UserCredentialsCreateManyInput)
    data!: Array<UserCredentialsCreateManyInput>;

    @Field(() => Boolean, {nullable:true})
    skipDuplicates?: boolean;
}
