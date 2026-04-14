import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCredentialsWhereInput } from './user-credentials-where.input';
import { Type } from 'class-transformer';
import { UserCredentialsUpdateWithoutUserInput } from './user-credentials-update-without-user.input';

@InputType()
export class UserCredentialsUpdateToOneWithWhereWithoutUserInput {

    @Field(() => UserCredentialsWhereInput, {nullable:true})
    @Type(() => UserCredentialsWhereInput)
    where?: UserCredentialsWhereInput;

    @Field(() => UserCredentialsUpdateWithoutUserInput, {nullable:false})
    @Type(() => UserCredentialsUpdateWithoutUserInput)
    data!: UserCredentialsUpdateWithoutUserInput;
}
