import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCredentialsCreateWithoutUserInput } from './user-credentials-create-without-user.input';
import { Type } from 'class-transformer';
import { UserCredentialsCreateOrConnectWithoutUserInput } from './user-credentials-create-or-connect-without-user.input';
import { Prisma } from '../../prisma/client';
import { UserCredentialsWhereUniqueInput } from './user-credentials-where-unique.input';

@InputType()
export class UserCredentialsUncheckedCreateNestedOneWithoutUserInput {

    @Field(() => UserCredentialsCreateWithoutUserInput, {nullable:true})
    @Type(() => UserCredentialsCreateWithoutUserInput)
    create?: UserCredentialsCreateWithoutUserInput;

    @Field(() => UserCredentialsCreateOrConnectWithoutUserInput, {nullable:true})
    @Type(() => UserCredentialsCreateOrConnectWithoutUserInput)
    connectOrCreate?: UserCredentialsCreateOrConnectWithoutUserInput;

    @Field(() => UserCredentialsWhereUniqueInput, {nullable:true})
    @Type(() => UserCredentialsWhereUniqueInput)
    connect?: Prisma.AtLeast<UserCredentialsWhereUniqueInput, 'userId'>;
}
