import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { UserCredentialsWhereUniqueInput } from './user-credentials-where-unique.input';
import { Type } from 'class-transformer';
import { UserCredentialsCreateWithoutUserInput } from './user-credentials-create-without-user.input';

@InputType()
export class UserCredentialsCreateOrConnectWithoutUserInput {

    @Field(() => UserCredentialsWhereUniqueInput, {nullable:false})
    @Type(() => UserCredentialsWhereUniqueInput)
    where!: Prisma.AtLeast<UserCredentialsWhereUniqueInput, 'userId'>;

    @Field(() => UserCredentialsCreateWithoutUserInput, {nullable:false})
    @Type(() => UserCredentialsCreateWithoutUserInput)
    create!: UserCredentialsCreateWithoutUserInput;
}
