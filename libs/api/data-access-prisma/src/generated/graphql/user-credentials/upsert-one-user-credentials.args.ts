import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { UserCredentialsWhereUniqueInput } from './user-credentials-where-unique.input';
import { Type } from 'class-transformer';
import { UserCredentialsCreateInput } from './user-credentials-create.input';
import { UserCredentialsUpdateInput } from './user-credentials-update.input';

@ArgsType()
export class UpsertOneUserCredentialsArgs {

    @Field(() => UserCredentialsWhereUniqueInput, {nullable:false})
    @Type(() => UserCredentialsWhereUniqueInput)
    where!: Prisma.AtLeast<UserCredentialsWhereUniqueInput, 'userId'>;

    @Field(() => UserCredentialsCreateInput, {nullable:false})
    @Type(() => UserCredentialsCreateInput)
    create!: UserCredentialsCreateInput;

    @Field(() => UserCredentialsUpdateInput, {nullable:false})
    @Type(() => UserCredentialsUpdateInput)
    update!: UserCredentialsUpdateInput;
}
