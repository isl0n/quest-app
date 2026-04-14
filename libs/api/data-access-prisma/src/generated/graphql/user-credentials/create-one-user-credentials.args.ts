import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { UserCredentialsCreateInput } from './user-credentials-create.input';
import { Type } from 'class-transformer';

@ArgsType()
export class CreateOneUserCredentialsArgs {

    @Field(() => UserCredentialsCreateInput, {nullable:false})
    @Type(() => UserCredentialsCreateInput)
    data!: UserCredentialsCreateInput;
}
