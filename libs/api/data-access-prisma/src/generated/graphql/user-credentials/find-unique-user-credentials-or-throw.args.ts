import { Field } from '@nestjs/graphql';
import { ArgsType } from '@nestjs/graphql';
import { Prisma } from '../../prisma/client';
import { UserCredentialsWhereUniqueInput } from './user-credentials-where-unique.input';
import { Type } from 'class-transformer';

@ArgsType()
export class FindUniqueUserCredentialsOrThrowArgs {

    @Field(() => UserCredentialsWhereUniqueInput, {nullable:false})
    @Type(() => UserCredentialsWhereUniqueInput)
    where!: Prisma.AtLeast<UserCredentialsWhereUniqueInput, 'userId'>;
}
