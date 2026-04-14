import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCredentialsUpdateWithoutUserInput } from './user-credentials-update-without-user.input';
import { Type } from 'class-transformer';
import { UserCredentialsCreateWithoutUserInput } from './user-credentials-create-without-user.input';
import { UserCredentialsWhereInput } from './user-credentials-where.input';

@InputType()
export class UserCredentialsUpsertWithoutUserInput {

    @Field(() => UserCredentialsUpdateWithoutUserInput, {nullable:false})
    @Type(() => UserCredentialsUpdateWithoutUserInput)
    update!: UserCredentialsUpdateWithoutUserInput;

    @Field(() => UserCredentialsCreateWithoutUserInput, {nullable:false})
    @Type(() => UserCredentialsCreateWithoutUserInput)
    create!: UserCredentialsCreateWithoutUserInput;

    @Field(() => UserCredentialsWhereInput, {nullable:true})
    @Type(() => UserCredentialsWhereInput)
    where?: UserCredentialsWhereInput;
}
