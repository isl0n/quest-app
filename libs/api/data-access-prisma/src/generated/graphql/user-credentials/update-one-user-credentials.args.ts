import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { UserCredentialsUpdateInput } from './user-credentials-update.input';
import { Type } from 'class-transformer';
import { Prisma } from '../../prisma/client';
import { UserCredentialsWhereUniqueInput } from './user-credentials-where-unique.input';

@ArgsType()
export class UpdateOneUserCredentialsArgs {

    @Field(() => UserCredentialsUpdateInput, {nullable:false})
    @Type(() => UserCredentialsUpdateInput)
    data!: UserCredentialsUpdateInput;

    @Field(() => UserCredentialsWhereUniqueInput, {nullable:false})
    @Type(() => UserCredentialsWhereUniqueInput)
    where!: Prisma.AtLeast<UserCredentialsWhereUniqueInput, 'userId'>;
}
