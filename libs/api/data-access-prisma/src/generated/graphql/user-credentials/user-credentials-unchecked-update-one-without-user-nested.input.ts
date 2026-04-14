import { Field } from '@nestjs/graphql';
import { InputType } from '@nestjs/graphql';
import { UserCredentialsCreateWithoutUserInput } from './user-credentials-create-without-user.input';
import { Type } from 'class-transformer';
import { UserCredentialsCreateOrConnectWithoutUserInput } from './user-credentials-create-or-connect-without-user.input';
import { UserCredentialsUpsertWithoutUserInput } from './user-credentials-upsert-without-user.input';
import { UserCredentialsWhereInput } from './user-credentials-where.input';
import { Prisma } from '../../prisma/client';
import { UserCredentialsWhereUniqueInput } from './user-credentials-where-unique.input';
import { UserCredentialsUpdateToOneWithWhereWithoutUserInput } from './user-credentials-update-to-one-with-where-without-user.input';

@InputType()
export class UserCredentialsUncheckedUpdateOneWithoutUserNestedInput {

    @Field(() => UserCredentialsCreateWithoutUserInput, {nullable:true})
    @Type(() => UserCredentialsCreateWithoutUserInput)
    create?: UserCredentialsCreateWithoutUserInput;

    @Field(() => UserCredentialsCreateOrConnectWithoutUserInput, {nullable:true})
    @Type(() => UserCredentialsCreateOrConnectWithoutUserInput)
    connectOrCreate?: UserCredentialsCreateOrConnectWithoutUserInput;

    @Field(() => UserCredentialsUpsertWithoutUserInput, {nullable:true})
    @Type(() => UserCredentialsUpsertWithoutUserInput)
    upsert?: UserCredentialsUpsertWithoutUserInput;

    @Field(() => UserCredentialsWhereInput, {nullable:true})
    @Type(() => UserCredentialsWhereInput)
    disconnect?: UserCredentialsWhereInput;

    @Field(() => UserCredentialsWhereInput, {nullable:true})
    @Type(() => UserCredentialsWhereInput)
    delete?: UserCredentialsWhereInput;

    @Field(() => UserCredentialsWhereUniqueInput, {nullable:true})
    @Type(() => UserCredentialsWhereUniqueInput)
    connect?: Prisma.AtLeast<UserCredentialsWhereUniqueInput, 'userId'>;

    @Field(() => UserCredentialsUpdateToOneWithWhereWithoutUserInput, {nullable:true})
    @Type(() => UserCredentialsUpdateToOneWithWhereWithoutUserInput)
    update?: UserCredentialsUpdateToOneWithWhereWithoutUserInput;
}
